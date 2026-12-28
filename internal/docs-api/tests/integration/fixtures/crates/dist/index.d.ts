/** What opens and closes. */
export interface Lid {
    /** Lifts the lid. */
    open(): void;
}
/**
 * A crate that things go into.
 *
 * @typeParam Value - What it holds.
 */
export interface Crate<Value> extends Lid {
    /** How many things are in it. */
    readonly size: number;
    /**
     * Puts one thing in.
     *
     * @remarks It lands on top.
     *
     * @param value - What to put in.
     * @returns The crate, for the next call.
     * @throws FullError when nothing more fits.
     */
    put(value: Value): Crate<Value>;
    /** Puts several things in, in the order they are given and with the space between them that was asked for. */
    put(values: ReadonlyArray<Value>, options: PutOptions<Value>, ...labels: ReadonlyArray<string>): Crate<Value>;
    /** Builds a crate of the same kind. */
    new (size: number): Crate<Value>;
    /** Takes everything out. */
    (): ReadonlyArray<Value>;
}
/** How things go into a crate. */
export interface PutOptions<Value> {
    /** Where each part goes. */
    readonly places?: {
        /** The part at the bottom, which carries all the others and so should be the heaviest one of them, if any is. */
        readonly bottom?: Value;
        readonly top?: Value;
    };
}
/** Says that a crate is full. */
export declare class FullError extends Error {
    #private;
    readonly code = "FULL";
    readonly crate: string;
    readonly held: number;
    readonly size: number;
    readonly wanted: number;
    private readonly seal;
    constructor(message: string, options: {
        crate: string;
        size: number;
    });
    static is(error: unknown): error is FullError;
}
/** A mark for what holds nothing. */
export interface Empty {
}
/** Packs one thing. */
export declare function pack(value: string): Crate<string>;
/** Packs several things. */
export declare function pack(values: ReadonlyArray<string>, options?: PutOptions<string>): Crate<string>;
/** Draws a crate. */
export declare function CrateView({ places, ...props }: PutOptions<string> & { readonly crate: Crate<string> }): string;
/** The sizes a crate comes in. */
export declare const sizes: {
    /** Fits under a bed. */
    flat: number;
    tall: number;
};
/** Says that a crate is gone. */
export declare class LostError extends Error {
    #private;
    readonly crate: string;
    private readonly seal;
    constructor(crate: string);
}
/** What lifts crates. */
export interface Crane {
    (crates: ReadonlyArray<string>, to: string, onDone?: () => void): Array<string>;
    readonly onSwing: (degrees: number, crate: Crate<string>, wind?: number) => boolean | undefined;
}
/** How a crate is lifted. */
export type Lift<Value> = (crates: ReadonlyArray<Crate<Value>>, onDone?: () => void) => Promise<void>;
/** Moves a crate. */
export declare function useCrate({ crate, places, ...options }: PutOptions<string> & Record<"crate", Crate<string>>): {
    readonly moves: {
        readonly moveTo: (place: string, crate: Crate<string>, onDone?: () => void) => Promise<string>;
    };
};
