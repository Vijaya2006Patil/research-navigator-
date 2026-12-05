import { createContext, useContext, useMemo, useState } from "react";

// Pages can tell the chatbot what the student is working on (e.g. their plan).
const Ctx = createContext({ context: "", setContext: () => {} });

export function ChatContextProvider({ children }) {
  const [context, setContext] = useState("");
  const value = useMemo(() => ({ context, setContext }), [context]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useChatContext = () => useContext(Ctx);
