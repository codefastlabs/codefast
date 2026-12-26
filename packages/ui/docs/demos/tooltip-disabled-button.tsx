import { Button } from "@codefast/ui/button";
import { Input } from "@codefast/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@codefast/ui/tooltip";
import { useState } from "react";

export default function TooltipDisabledButton() {
  const [message, setMessage] = useState("");
  const isEmpty = message.trim() === "";

  return (
    <form
      className="flex w-80 max-w-full gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setMessage("");
      }}
    >
      <Input
        aria-label="Message"
        placeholder="Message"
        value={message}
        onChange={(event) => {
          setMessage(event.target.value);
        }}
      />
      <TooltipProvider>
        <Tooltip defaultOpen>
          <TooltipTrigger asChild>
            <Button
              aria-disabled={isEmpty}
              className="aria-disabled:opacity-50"
              type="submit"
              onClick={(event) => {
                if (isEmpty) {
                  event.preventDefault();
                }
              }}
            >
              Send
            </Button>
          </TooltipTrigger>
          {isEmpty ? <TooltipContent align="end">Write a message first</TooltipContent> : null}
        </Tooltip>
      </TooltipProvider>
    </form>
  );
}
