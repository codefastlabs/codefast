/** The program the first-container tutorial builds: a constant, a factory that needs it, and the scope between them. */
// #region tokens
import { Container, token } from "@codefast/di";

interface Greeter {
  greet(name: string): string;
}

const MessageToken = token<string>("hello:Message");
const GreeterToken = token<Greeter>("hello:Greeter");
// #endregion

// #region bind
const container = Container.create();

container.bind(MessageToken).toConstantValue("Good day");
container
  .bind(GreeterToken)
  .toResolved(
    (message) => {
      console.log("building the greeter");

      return { greet: (name) => `${message}, ${name}.` };
    },
    [MessageToken],
  )
  .singleton();
// #endregion

// #region use
// building the greeter
// Good day, Alice.
console.log(container.resolve(GreeterToken).greet("Alice"));
// Good day, Bob.
console.log(container.resolve(GreeterToken).greet("Bob"));
// #endregion
