export default function Typography() {
  return (
    <article className="flex max-w-prose flex-col gap-4">
      <h2 className="font-heading text-3xl font-semibold tracking-tight text-balance">Plan a walk in the mountains</h2>
      <p className="text-lg text-muted-foreground">
        A good day starts the evening before, with a map and a look at the weather.
      </p>
      <h3 className="mt-2 font-heading text-xl font-semibold tracking-tight">Pick a route</h3>
      <p className="leading-7">
        Choose a path you can finish in daylight. The{" "}
        <a className="font-medium text-primary underline underline-offset-4" href="#routes">
          list of routes
        </a>{" "}
        says how long each one takes. Take with you:
      </p>
      <ul className="flex list-disc flex-col gap-1 ps-5">
        <li>water for the whole day</li>
        <li>warm clothes, even in July</li>
        <li>the number of the mountain rescue</li>
      </ul>
      <blockquote className="border-s-2 ps-4 text-muted-foreground italic">
        If the clouds come in, turn around. The mountain is still there next week.
      </blockquote>
      <p className="leading-7">
        Save the route as <code className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em]">ridge.gpx</code>{" "}
        before you leave, because there is no signal on the way.
      </p>
    </article>
  );
}
