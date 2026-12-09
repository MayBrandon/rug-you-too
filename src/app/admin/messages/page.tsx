import { createClient } from "@/lib/supabase/server";
import { MessageLigne } from "@/components/admin/messages/MessageLigne";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  const supabase = createClient();
  const { data: messages } = await supabase
    .from("messages_contact")
    .select("*")
    .order("traite", { ascending: true })
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl">Messages</h1>
      <div className="flex flex-col gap-3">
        {(messages ?? []).map((m) => (
          <MessageLigne
            key={m.id}
            m={{
              id: m.id,
              nom: m.nom,
              email: m.email,
              telephone: m.telephone,
              sujet: m.sujet,
              message: m.message,
              traite: m.traite,
              createdAt: m.created_at,
            }}
          />
        ))}
        {!messages?.length && <p className="text-ink-faint">Aucun message pour le moment.</p>}
      </div>
    </div>
  );
}
