// #region usage
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@codefast/ui/message-scroller";
// #endregion

export default function MessageScrollerUsage() {
  return (
    // #region usage
    <MessageScrollerProvider>
      <MessageScroller className="h-44">
        <MessageScrollerViewport aria-label="Conversation">
          <MessageScrollerContent>
            <MessageScrollerItem messageId="m1">Did the nightly build pass?</MessageScrollerItem>
            <MessageScrollerItem messageId="m2">Two tests failed on Windows.</MessageScrollerItem>
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
    // #endregion
  );
}
