import type { Binding, BindingSlot } from "#core/binding";
import { bindingSlotEquals } from "#core/binding";
import { getOrInsert } from "#core/map-upsert";
import { advanceStateEpoch } from "#core/state-epoch";
import type { BindingTag } from "#core/tag";
import type { Token } from "#core/token";
import type { BindingIdentifier, Constructor, DependencyKey } from "#core/types";

/**
 * Everything the registry knows about a token that is more than one default-slot binding.
 *
 * @remarks A token carrying several bindings, a tagged slot or a predicate needs its list and its
 * tagged indexes; the common token — one default-slot binding and nothing else — needs neither and
 * never gets a record. The indexes stay unallocated until a tagged slot lands on the token.
 */
interface TokenRecord {
  /**
   * In the order in which they were made. An append lands in place; anything else replaces the array,
   * so a walk that read its length first is never shifted under.
   */
  bindings: Array<Binding>;
  /**
   * The default-slot occupant — the one binding with no criterion, no predicate and no membership,
   * so last-wins gives it its slot alone. Indexed like the tagged slots, so an add finds who it
   * displaces without walking the list.
   */
  defaultOccupant: Binding | undefined;
  /** Bindings whose slot carries exactly one criterion, keyed by that interned criterion. */
  simple: Map<BindingTag, Binding> | undefined;
  /** Bindings whose slot carries two or more criteria, bucketed by their first criterion. */
  multi: Map<BindingTag, Array<Binding>> | undefined;
  /**
   * How many more are to join these at the end of a load, save those that `#awaitedLone` counts. Until then, a record
   * without a binding keeps the place.
   */
  awaited: number;
}

const NO_BINDINGS: ReadonlyArray<Binding> = Object.freeze([]);

/** One construction site, so every record shares a hidden class. */
function createTokenRecord(): TokenRecord {
  return {
    bindings: [],
    defaultOccupant: undefined,
    simple: undefined,
    multi: undefined,
    awaited: 0,
  };
}

/**
 * One container's binding store, indexed by token, binding id, and slot for fast lookup.
 *
 * @since 0.3.16-canary.0
 */
/**
 * One shared empty map answers every read of a registry nothing was bound into, so a container
 * that only ever resolves through its parent — every per-request child — allocates no map.
 */
const EMPTY_LONE: Map<DependencyKey, Binding | undefined> = new Map();

const HELD_CONSTANT = 1;
const HELD_ALIAS = 2;

/**
 * @since 0.11.0
 */
export class BindingRegistry {
  // Monotonic mutation counter — lets resolvers version-stamp lookup caches across a container chain.
  #version = 0;
  // The common token lives here and nowhere else: exactly one default-slot binding, so the hot read
  // of every resolve is a bare `Map.get` and a plain bind is one map write. Where only a binding that
  // waits for the end of a load is to come, `undefined` keeps its place, and reads as an absent token.
  #lone: Map<DependencyKey, Binding | undefined> = EMPTY_LONE;
  // How many bindings wait for the end of a load. While none does, a bind needs no second probe for an empty place.
  #awaited = 0;
  // How many default-slot bindings of a token wait, not counting the one that an empty place above stands for.
  #awaitedLone: Map<DependencyKey, number> | undefined;
  // Every other token — several bindings, a tagged slot, a predicate — has a record here, and the bindings
  // of a token are in exactly one of the two maps. Allocated by the first token that needs a record.
  #records: Map<DependencyKey, TokenRecord> | undefined;
  // Built on the first id-keyed read and maintained from then on: a bind-and-resolve container
  // never asks by id, so it never pays for the second map.
  #byId: Map<BindingIdentifier, Binding> | undefined;
  // Set when the first tagged slot lands and never cleared, like the tagged maps it stands for.
  #taggedIndexBuilt = false;

  // Kinds registered here at least once, never cleared: only the negative answers must be exact, so a
  // container holding no constant skips its teardown sweep and one holding no alias skips its forwarding probe.
  #heldKinds = 0;

  /** Monotonic version — increments on every mutation. */
  get version(): number {
    return this.#version;
  }

  // Every mutation moves the process-wide epoch too, which is what lets a descendant's cache skip
  // re-summing the chain while nothing anywhere has changed.
  #bump(): void {
    this.#version += 1;
    advanceStateEpoch();
  }

  /** Whether a constant has ever been registered here, and so whether teardown has anything to sweep. */
  get hasHeldConstantBinding(): boolean {
    return (this.#heldKinds & HELD_CONSTANT) !== 0;
  }

  /** Whether an alias has ever been registered here, and so whether a candidate list can hold one. */
  get hasHeldAlias(): boolean {
    return (this.#heldKinds & HELD_ALIAS) !== 0;
  }

  /** Whether the deferred tagged-slot index has had to be built. */
  get isTaggedIndexBuilt(): boolean {
    return this.#taggedIndexBuilt;
  }

  /** Whether an id-keyed operation has had to build the id index. */
  get isIdIndexBuilt(): boolean {
    return this.#byId !== undefined;
  }

  /** Whether a token carrying more than one default-slot binding has had to build the record map. */
  get isRecordMapBuilt(): boolean {
    return this.#records !== undefined;
  }

  /**
   * Registers a mutation the indexes don't care about (a fluent chain refining scope or an
   * activation hook in place), so version-stamped resolver caches still invalidate.
   */
  touch(): void {
    this.#bump();
  }

  /**
   * Adds a binding and returns the one that it displaces, if any: of two in one slot, the one made last keeps it.
   *
   * @remarks The binding is stored by reference — it must come from the one binding builder, which
   * is what guarantees the single hidden class the resolver's hot reads depend on.
   */
  add(binding: Binding): Binding | undefined {
    this.#noteAdded(binding);
    const key: DependencyKey = binding.token;
    const record = this.#records?.get(key);
    if (record !== undefined && record.bindings.length !== 0) {
      return this.#addToRecord(key, record, binding);
    }
    // The common bind: a fresh token taking the lone seat, one probe and one write. Kept small enough to be inlined.
    if (
      record === undefined &&
      this.#awaited === 0 &&
      isDefaultSlotBinding(binding) &&
      this.#lone.get(key) === undefined
    ) {
      this.#byId?.set(binding.identifier, binding);
      this.#setLone(key, binding);
      return undefined;
    }
    return this.#join(key, record, binding, false);
  }

  /**
   * Adds a binding that has waited in its place, among the others in the order in which all were made. Returns the one
   * that is displaced, which is this one when its slot has got a later one meanwhile.
   */
  addAwaited(binding: Binding): Binding | undefined {
    this.#noteAdded(binding);
    this.#awaited -= 1;
    const key: DependencyKey = binding.token;
    const record = this.#records?.get(key);
    const isLone = isDefaultSlotBinding(binding);
    if (record !== undefined && !isLone) {
      record.awaited -= 1;
    }
    if (record === undefined || record.bindings.length === 0) {
      return this.#join(key, record, binding, true);
    }
    if (isLone) {
      this.#countAwaitedLone(key, -1);
    }
    return this.#addToRecord(key, record, binding);
  }

  #noteAdded(binding: Binding): void {
    this.#bump();
    if (binding.kind === "constant") {
      this.#heldKinds |= HELD_CONSTANT;
    } else if (binding.kind === "alias") {
      this.#heldKinds |= HELD_ALIAS;
    }
  }

  /** Adds a binding to a token that has a lone binding, an empty place in either map, or nothing. */
  #join(key: DependencyKey, place: TokenRecord | undefined, binding: Binding, isAwaited: boolean): Binding | undefined {
    const occupant = this.#lone.get(key);
    const hasEmptySeat = occupant === undefined && this.#awaited !== 0 && this.#lone.has(key);
    if (!isDefaultSlotBinding(binding)) {
      // A second shape joins the token, which is what a record is for. What waits for the lone seat is to join it too.
      if (hasEmptySeat) {
        this.#countAwaitedLone(key, 1);
      }
      if (hasEmptySeat || occupant !== undefined) {
        this.#deleteLone(key);
      }
      this.#byId?.set(binding.identifier, binding);
      this.#fillRecord(key, place, occupant === undefined ? [binding] : sortByAge(occupant, binding));
      return undefined;
    }
    if (hasEmptySeat && !isAwaited) {
      // It stood for one that still waits.
      this.#countAwaitedLone(key, 1);
    }
    if (occupant !== undefined && isAwaited) {
      this.#countAwaitedLone(key, -1);
    }
    // Same slot, the one made last wins: it takes the lone seat and nothing else moves.
    if (occupant !== undefined && occupant.identifier > binding.identifier) {
      return binding;
    }
    if (this.#byId !== undefined) {
      if (occupant !== undefined) {
        this.#byId.delete(occupant.identifier);
      }
      this.#byId.set(binding.identifier, binding);
    }
    this.#setLone(key, binding);
    return occupant;
  }

  /**
   * Has the token of a binding that waits for the end of a load take its place now, not only when the load ends. A token
   * keeps its place in a map as long as a binding of it is there or waits to come there.
   */
  reservePlace(binding: Binding): void {
    this.#awaited += 1;
    const key: DependencyKey = binding.token;
    const record = this.#records?.get(key);
    if (!isDefaultSlotBinding(binding)) {
      (record ?? this.#createRecord(key)).awaited += 1;
    } else if (this.#lone.has(key) || (record !== undefined && record.bindings.length !== 0)) {
      this.#countAwaitedLone(key, 1);
    } else {
      this.#setLone(key, undefined);
    }
  }

  /** Ends the wait of a binding that will not be added. */
  releasePlace(binding: Binding): void {
    this.#awaited -= 1;
    const key: DependencyKey = binding.token;
    if (!isDefaultSlotBinding(binding)) {
      const record = this.#records!.get(key)!;
      record.awaited -= 1;
      this.#settle(key, record);
    } else if (this.#lone.has(key) && this.#lone.get(key) === undefined) {
      this.#vacateLone(key);
    } else {
      this.#countAwaitedLone(key, -1);
    }
  }

  #countAwaitedLone(key: DependencyKey, change: 1 | -1): void {
    const awaited = (this.#awaitedLone ??= new Map<DependencyKey, number>());
    const count = (awaited.get(key) ?? 0) + change;
    if (count === 0) {
      awaited.delete(key);
    } else {
      awaited.set(key, count);
    }
  }

  /** Remove all bindings for a token. Returns removed bindings. */
  removeByToken(token: Token<unknown> | Constructor): Array<Binding> {
    this.#bump();
    const lone = this.#lone.get(token);
    if (lone !== undefined) {
      this.#vacateLone(token);
      this.#byId?.delete(lone.identifier);
      return [lone];
    }
    const record = this.#records?.get(token);
    if (record === undefined) {
      return [];
    }
    const { bindings } = record;
    this.#emptyRecord(record);
    this.#settle(token, record);
    if (this.#byId !== undefined) {
      for (const binding of bindings) {
        this.#byId.delete(binding.identifier);
      }
    }
    return bindings;
  }

  /** Remove a specific binding by ID. Returns the removed binding or undefined. */
  removeById(id: BindingIdentifier): Binding | undefined {
    const byId = this.#ensureById();
    const binding = byId.get(id);
    if (binding === undefined) {
      return undefined;
    }
    this.#bump();
    byId.delete(id);
    const key: DependencyKey = binding.token;
    if (this.#lone.get(key)?.identifier === id) {
      this.#vacateLone(key);
      return binding;
    }
    const record = this.#records?.get(key);
    if (record !== undefined) {
      const bindingIndex = record.bindings.findIndex((candidate) => candidate.identifier === id);
      // Replaced, never spliced: a walk holding the current array must not lose its place.
      if (bindingIndex !== -1) {
        record.bindings = record.bindings.toSpliced(bindingIndex, 1);
      }
      this.#deindexSlot(record, binding);
      this.#settle(key, record);
    }
    return binding;
  }

  /**
   * Get all bindings for a token.
   *
   * @remarks Allocates a one-element list for a lone default-slot binding, so a hot path asks
   * `getFastDefault()` first and reaches here only for a token that keeps a record.
   */
  getAll(token: Token<unknown> | Constructor): ReadonlyArray<Binding> {
    const lone = this.#lone.get(token);
    return lone === undefined ? this.getRecorded(token) : [lone];
  }

  /**
   * The bindings of a token that keeps a record, or none.
   *
   * @remarks For a caller whose lone-map probe has just missed: the record map is all that is left
   * to ask, and a lone binding's one-element list is never materialised here.
   */
  getRecorded(token: Token<unknown> | Constructor): ReadonlyArray<Binding> {
    return this.#records?.get(token)?.bindings ?? NO_BINDINGS;
  }

  /** Get binding by ID. */
  getById(id: BindingIdentifier): Binding | undefined {
    return this.#ensureById().get(id);
  }

  /** Check if any binding exists for token. */
  has(token: Token<unknown> | Constructor): boolean {
    // The size read keeps a container that never bound anything — every per-request child — off the probe.
    return (
      (this.#lone.size !== 0 && this.#lone.get(token) !== undefined) ||
      (this.#records !== undefined && this.getRecorded(token).length !== 0)
    );
  }

  /** All bindings in the registry. */
  allBindings(): ReadonlyArray<Binding> {
    if (this.#lone.size === 0 && this.#records === undefined) {
      return NO_BINDINGS;
    }
    const allBindings: Array<Binding> = [...this.#lone.values()].filter((binding) => binding !== undefined);
    for (const record of this.#records?.values() ?? []) {
      allBindings.push(...record.bindings);
    }
    return allBindings;
  }

  /** Remove all bindings. Returns all removed. */
  clear(): ReadonlyArray<Binding> {
    this.#bump();
    const all = this.allBindings();
    this.#clearLone();
    this.#records?.clear();
    this.#byId?.clear();
    return all;
  }

  /**
   * The binding indexed under one criterion.
   *
   * @remarks Exact, with no re-check: criteria are interned, so a `Map` keyed by the pair answers by
   * identity — where a value-keyed map answered by SameValueZero and parted from `Object.is` on ±0.
   */
  getSimpleTagged(token: Token<unknown> | Constructor, criterion: BindingTag): Binding | undefined {
    return this.#records?.get(token)?.simple?.get(criterion);
  }

  /** The binding whose slot is exactly these two criteria, declared in either order, or `undefined`. */
  getPairTagged(token: Token<unknown> | Constructor, first: BindingTag, second: BindingTag): Binding | undefined {
    const multi = this.#records?.get(token)?.multi;
    if (multi === undefined) {
      return undefined;
    }
    return findPairIn(multi.get(first), first, second) ?? findPairIn(multi.get(second), first, second);
  }

  /**
   * The multi-tag bindings whose slot's first criterion is `criterion`.
   *
   * @remarks A prefilter, not an answer: a bucket member's remaining tags still have to be matched
   * against the request — first-criterion bucketing only guarantees each candidate appears once.
   */
  getMultiTagged(token: Token<unknown> | Constructor, criterion: BindingTag): ReadonlyArray<Binding> | undefined {
    return this.#records?.get(token)?.multi?.get(criterion);
  }

  /**
   * Whether any binding for the token carries a `when()` predicate.
   *
   * @remarks Only a token that keeps a record can hold a predicate — a lone binding is default-slot
   * with none — so an index fast lane consults this to decline to full selection when the
   * more-specific rule's predicate step could apply.
   */
  hasPredicateCandidate(token: Token<unknown> | Constructor): boolean {
    const bindings = this.getRecorded(token);
    for (let index = 0; index < bindings.length; index += 1) {
      if (bindings[index]!.predicate !== undefined) {
        return true;
      }
    }
    return false;
  }

  /** The binding holding a token's default slot — lone or recorded — or `undefined` when none does. */
  getDefaultSlotBinding(token: Token<unknown> | Constructor): Binding | undefined {
    return this.#lone.get(token) ?? this.#records?.get(token)?.defaultOccupant;
  }

  /**
   * The token's default-slot alias, which forwards a request's criteria to its target, or `undefined`.
   *
   * @remarks A registry that never held an alias answers without probing, so a request missing every slot of a
   * token pays for forwarding only where forwarding can happen.
   */
  defaultSlotAlias(token: Token<unknown> | Constructor): Binding | undefined {
    if ((this.#heldKinds & HELD_ALIAS) === 0) {
      return undefined;
    }
    const occupant = this.getDefaultSlotBinding(token);
    return occupant !== undefined && occupant.kind === "alias" ? occupant : undefined;
  }

  /** A token's lone default-slot binding — the first read of every synchronous resolve. */
  getFastDefault(token: Token<unknown> | Constructor): Binding | undefined {
    return this.#lone.get(token);
  }

  #createRecord(key: DependencyKey): TokenRecord {
    const record = createTokenRecord();
    (this.#records ??= new Map<DependencyKey, TokenRecord>()).set(key, record);
    return record;
  }

  /** Puts the first bindings of a token into a record: the one that has kept its place, if there is one. */
  #fillRecord(key: DependencyKey, place: TokenRecord | undefined, bindings: Array<Binding>): void {
    const record = place ?? this.#createRecord(key);
    record.bindings = bindings;
    // A promoted lone binding carries its slot into the record, so index every founding binding.
    for (const binding of bindings) {
      this.#indexSlot(record, binding);
    }
  }

  #emptyRecord(record: TokenRecord): void {
    record.bindings = [];
    record.defaultOccupant = undefined;
    record.simple = undefined;
    record.multi = undefined;
  }

  /** The binding occupying `slot` in this record, found through the slot indexes, or `undefined`. */
  #slotOccupant(record: TokenRecord, slot: BindingSlot): Binding | undefined {
    const { tags } = slot;
    if (tags.length === 0) {
      return record.defaultOccupant;
    }
    if (tags.length === 1) {
      return record.simple?.get(tags[0]!);
    }
    // Two-plus criteria are rare and can be bucketed under either criterion, so the list decides.
    return record.bindings.find(
      (candidate) => !isPurePredicateBinding(candidate) && bindingSlotEquals(candidate.slot, slot),
    );
  }

  #addToRecord(key: DependencyKey, record: TokenRecord, binding: Binding): Binding | undefined {
    // Last-wins applies only to a slot-based newcomer, and the slot indexes name its occupant
    // directly — so a member joining a collection of members displaces nobody without a list walk.
    let displacedBinding: Binding | undefined;
    if (!isPurePredicateBinding(binding)) {
      displacedBinding = this.#slotOccupant(record, binding.slot);
      if (displacedBinding !== undefined) {
        if (displacedBinding.identifier > binding.identifier) {
          return binding;
        }
        this.#byId?.delete(displacedBinding.identifier);
        this.#deindexSlot(record, displacedBinding);
      }
    }
    // A selection may be walking this list inside a `when()` predicate. An append past the length it
    // read cannot shift it, so it lands in place; anything else replaces the array instead.
    if (displacedBinding !== undefined) {
      record.bindings = record.bindings.filter((candidate) => candidate !== displacedBinding);
    }
    const newest = record.bindings.at(-1);
    if (newest === undefined || newest.identifier < binding.identifier) {
      record.bindings.push(binding);
    } else {
      const older = record.bindings.findLastIndex(({ identifier }) => identifier < binding.identifier);
      record.bindings = record.bindings.toSpliced(older + 1, 0, binding);
    }
    this.#byId?.set(binding.identifier, binding);
    this.#indexSlot(record, binding);
    this.#settle(key, record);
    return displacedBinding;
  }

  // A record that shrank to one default-slot binding goes back to the lone map; an empty one goes, unless more are
  // to join it.
  #settle(key: DependencyKey, record: TokenRecord): void {
    const { bindings } = record;
    if (bindings.length === 1 && isDefaultSlotBinding(bindings[0]!)) {
      this.#emptyRecord(record);
      this.#setLone(key, bindings[0]);
    }
    if (record.bindings.length !== 0) {
      return;
    }
    if (record.awaited === 0) {
      this.#records!.delete(key);
    }
    // One in the default slot that was to join the record waits for the lone seat again.
    if (this.#awaitedLone?.has(key) === true && !this.#lone.has(key)) {
      this.#countAwaitedLone(key, -1);
      this.#setLone(key, undefined);
    }
  }

  /** Empties the seat of a token in the lone map, and keeps its place for one that still waits. */
  #vacateLone(key: DependencyKey): void {
    if (this.#awaitedLone?.has(key) === true) {
      this.#countAwaitedLone(key, -1);
      this.#setLone(key, undefined);
    } else {
      this.#deleteLone(key);
    }
  }

  // Every write to the lone map goes through these three, so a cache of its entries has one place to follow them.
  #setLone(key: DependencyKey, binding: Binding | undefined): void {
    let lone = this.#lone;
    if (lone === EMPTY_LONE) {
      lone = this.#lone = new Map<DependencyKey, Binding | undefined>();
    }
    lone.set(key, binding);
  }

  #deleteLone(key: DependencyKey): void {
    this.#lone.delete(key);
  }

  #clearLone(): void {
    this.#lone.clear();
  }

  #ensureById(): Map<BindingIdentifier, Binding> {
    if (this.#byId === undefined) {
      const byId = new Map<BindingIdentifier, Binding>();
      for (const binding of this.allBindings()) {
        byId.set(binding.identifier, binding);
      }
      this.#byId = byId;
    }
    return this.#byId;
  }

  // Indexes a binding by its slot so an add finds who it displaces without walking the list: the
  // default slot in `defaultOccupant`, one criterion in the exact map, more in the first-criterion
  // bucket. A collection member or a predicate-only binding occupies no slot and is left unindexed.
  #indexSlot(record: TokenRecord, binding: Binding): void {
    if (isPurePredicateBinding(binding)) {
      return;
    }
    const { tags } = binding.slot;
    if (tags.length === 0) {
      record.defaultOccupant = binding;
      return;
    }
    this.#taggedIndexBuilt = true;
    if (tags.length === 1) {
      (record.simple ??= new Map()).set(tags[0]!, binding);
    } else {
      getOrInsert((record.multi ??= new Map()), tags[0]!, []).push(binding);
    }
  }

  #deindexSlot(record: TokenRecord, binding: Binding): void {
    if (isPurePredicateBinding(binding)) {
      return;
    }
    const { tags } = binding.slot;
    if (tags.length === 0) {
      if (record.defaultOccupant?.identifier === binding.identifier) {
        record.defaultOccupant = undefined;
      }
      return;
    }
    if (tags.length === 1) {
      if (record.simple?.get(tags[0]!)?.identifier === binding.identifier) {
        record.simple.delete(tags[0]!);
      }
    } else if (tags.length >= 2) {
      const bucket = record.multi?.get(tags[0]!);
      const bindingIndex = bucket?.findIndex((candidate) => candidate.identifier === binding.identifier) ?? -1;
      // Spliced in place: nothing walks a bucket while user code runs — candidates are gathered
      // into their own array before any predicate is evaluated.
      if (bindingIndex !== -1) {
        bucket!.splice(bindingIndex, 1);
      }
    }
  }
}

function sortByAge(first: Binding, second: Binding): Array<Binding> {
  return first.identifier < second.identifier ? [first, second] : [second, first];
}

/** A binding nothing has to be matched against: the default slot, no predicate, not a collection member. */
function isDefaultSlotBinding(binding: Binding): boolean {
  return binding.slot.tags.length === 0 && binding.predicate === undefined && !binding.isMany;
}

/** A binding that occupies no slot — a collection member, or a predicate with no slot constraint — so last-wins does not apply to it. */
function isPurePredicateBinding(binding: Binding): boolean {
  return binding.isMany || (binding.predicate !== undefined && binding.slot.tags.length === 0);
}

// A bucket is keyed by its members' first criterion, so the pair is read from whichever came first.
function findPairIn(
  bucket: ReadonlyArray<Binding> | undefined,
  first: BindingTag,
  second: BindingTag,
): Binding | undefined {
  if (bucket === undefined) {
    return undefined;
  }
  for (let index = 0; index < bucket.length; index += 1) {
    const { tags } = bucket[index]!.slot;
    if (tags.length === 2 && (tags[0] === first ? tags[1] === second : tags[0] === second && tags[1] === first)) {
      return bucket[index];
    }
  }
  return undefined;
}
