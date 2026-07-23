import { useEffect, useRef, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import { trpc, withAutoRefresh } from "../lib/trpc";

interface ConversationSummary {
  id: number;
  title: string;
  updatedAt: string;
}
interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
}

export function DashboardChat() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  async function loadConversations() {
    const list = await withAutoRefresh(() => trpc.chat.getConversations.query());
    setConversations(list as ConversationSummary[]);
    if (list.length > 0 && activeId === null) {
      selectConversation(list[0].id);
    }
  }

  async function selectConversation(id: number) {
    setActiveId(id);
    const msgs = await withAutoRefresh(() => trpc.chat.getMessages.query({ conversationId: id }));
    setMessages(msgs as Message[]);
  }

  async function startNewConversation() {
    const { id } = await withAutoRefresh(() => trpc.chat.createConversation.mutate({}));
    await loadConversations();
    await selectConversation(id);
  }

  useEffect(() => {
    loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight });
  }, [messages]);

  async function handleSend() {
    const content = input.trim();
    if (!content) return;
    setError(null);

    let conversationId = activeId;
    if (conversationId === null) {
      const created = await withAutoRefresh(() => trpc.chat.createConversation.mutate({}));
      conversationId = created.id;
      setActiveId(conversationId);
      await loadConversations();
    }

    setMessages((prev) => [...prev, { id: Date.now(), role: "user", content }]);
    setInput("");
    setSending(true);
    try {
      const result = await withAutoRefresh(() =>
        trpc.chat.sendMessage.mutate({ conversationId: conversationId as number, content })
      );
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: "assistant", content: result.reply }]);
    } catch (err) {
      if (err instanceof TRPCClientError && err.data?.code === "TOO_MANY_REQUESTS") {
        setError("Você atingiu o limite mensal de mensagens do plano Gratuito. Faça upgrade para continuar.");
      } else {
        setError("Não foi possível obter uma resposta agora. Tente novamente.");
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <div className="section-head" style={{ marginBottom: 24 }}>
        <div className="eyebrow">Consulta assistida</div>
        <h2>Perito IA</h2>
      </div>

      <div className="chat-list">
        <button className={activeId === null ? "active" : ""} onClick={startNewConversation}>+ Nova conversa</button>
        {conversations.map((c) => (
          <button key={c.id} className={activeId === c.id ? "active" : ""} onClick={() => selectConversation(c.id)}>
            {c.title}
          </button>
        ))}
      </div>

      <div className="chat-shell">
        <div className="chat-head">
          <h4><span className="dot" />Agente Perito — sessão ativa</h4>
        </div>
        <div className="chat-body" ref={bodyRef}>
          {messages.length === 0 && (
            <div className="msg assistant">
              <div className="msg-role">Agente Perito</div>
              Descreva o caso: datas de admissão/demissão, salário-base, jornada e verbas de interesse.
            </div>
          )}
          {messages.map((m) => (
            <div className={`msg ${m.role}`} key={m.id}>
              <div className="msg-role">{m.role === "user" ? "Você" : "Agente Perito"}</div>
              {m.content}
            </div>
          ))}
          {sending && (
            <div className="msg assistant">
              <div className="msg-role">Agente Perito</div>
              <span className="spinner" /> digitando…
            </div>
          )}
        </div>
        <div className="chat-input">
          <textarea
            placeholder="Descreva o caso ou faça sua pergunta…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <button className="btn brass" onClick={handleSend} disabled={sending}>Enviar</button>
        </div>
      </div>
      {error && <div className="form-error" style={{ marginTop: 16 }}>{error}</div>}
    </div>
  );
}
