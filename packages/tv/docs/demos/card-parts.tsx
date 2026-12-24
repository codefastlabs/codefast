// #region parts
import type { VariantProps } from "@codefast/tv";
import type { ComponentProps } from "react";
import { createContext, use } from "react";

import { card } from "./card";

const CardContext = createContext(card());

interface CardProps extends ComponentProps<"div">, VariantProps<typeof card> {}

export function Card({ className, elevated, size, ...props }: CardProps) {
  const slots = card({ elevated, size });

  return (
    <CardContext value={slots}>
      <div className={slots.base({ className })} {...props} />
    </CardContext>
  );
}

export function CardTitle({ className, ...props }: ComponentProps<"div">) {
  const { title } = use(CardContext);

  return <div className={title({ className })} {...props} />;
}
// #endregion

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  const { header } = use(CardContext);

  return <div className={header({ className })} {...props} />;
}

export function CardBody({ className, ...props }: ComponentProps<"div">) {
  const { body } = use(CardContext);

  return <div className={body({ className })} {...props} />;
}

export default function CardPartsDemo() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-4">
      <Card className="w-56">
        <CardHeader>
          <CardTitle>Storage</CardTitle>
        </CardHeader>
        <CardBody>42 GB of 100 GB used.</CardBody>
      </Card>
      <Card elevated className="w-56" size="sm">
        <CardHeader>
          <CardTitle className="text-primary">Seats</CardTitle>
        </CardHeader>
        <CardBody>7 of 10 seats taken.</CardBody>
      </Card>
    </div>
  );
}
