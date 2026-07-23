import { useState, type FormEvent } from "react";
import { trpc } from "../lib/trpc";

export function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      await trpc.contact.submit.mutate({ name, email, message });
      setStatus("sent");
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section style={{ paddingTop: 56 }}>
      <div className="wrap" style={{ maxWidth: 620 }}>
        <div className="section-head">
          <div className="eyebrow">Fale conosco</div>
          <h2>Contato</h2>
          <p>Dúvidas sobre planos, parcerias ou suporte técnico — a equipe da Voxta CodeLabs responde por aqui.</p>
        </div>

        {status === "sent" ? (
          <div className="auth-card" style={{ maxWidth: "none" }}>
            <h2>Mensagem enviada</h2>
            <p className="sub">Obrigado pelo contato — retornaremos em breve.</p>
          </div>
        ) : (
          <form className="auth-card" style={{ maxWidth: "none", padding: 0, border: "none", background: "none" }} onSubmit={handleSubmit}>
            {status === "error" && <div className="form-error">Não foi possível enviar sua mensagem. Tente novamente.</div>}
            <div className="field">
              <label htmlFor="c-name">Nome</label>
              <input id="c-name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="c-email">E-mail</label>
              <input id="c-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="c-message">Mensagem</label>
              <textarea id="c-message" rows={5} required minLength={10} value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
            <button className="btn brass" type="submit" disabled={status === "sending"}>
              {status === "sending" ? <span className="spinner" /> : "Enviar mensagem"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
