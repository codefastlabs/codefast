import { button } from "./button";

export default function ButtonLink() {
  return (
    <a className={button({ className: "no-underline", variant: "outline" })} href="/api">
      Open the API reference
    </a>
  );
}
