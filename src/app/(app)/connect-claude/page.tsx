"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { questFetch } from "@/components/quest/quest-api";

const PATH = "/api/connector-key";
type KeyInfo = { created_at: string; last_used_at: string | null } | null;

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-1">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-center justify-between gap-2 rounded-xl bg-muted p-3">
        <span className="break-all font-mono text-sm">{value}</span>
        <Button variant="ghost" size="sm" onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => {})}>
          <Copy className="mr-1 h-4 w-4" /> {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}

export default function ConnectClaudePage() {
  const [info, setInfo] = useState<KeyInfo | undefined>(undefined);
  const [secret, setSecret] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => questFetch<{ key: KeyInfo }>(PATH).then((r) => setInfo(r.key)), []);
  useEffect(() => {
    setAddress(`${window.location.origin}/api/mcp`);
    load().catch((e) => setError(e instanceof Error ? e.message : "Couldn't load this page."));
  }, [load]);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work.");
    } finally {
      setBusy(false);
    }
  };
  const make = () => {
    if (info && !window.confirm("Make a new key? The old one stops working right away.")) return;
    run(async () => setSecret((await questFetch<{ secret: string }>(PATH, { method: "POST" })).secret));
  };
  const remove = () => {
    if (!window.confirm("Disconnect Claude? The key stops working right away.")) return;
    run(async () => { await questFetch(PATH, { method: "DELETE" }); setSecret(null); });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-headline text-3xl font-semibold tracking-tight">Connect Claude</h1>
        <p className="mt-2 text-muted-foreground">
          Ask Claude about StudyChalk, or have it confirm a teacher. Claude sees totals and teachers&apos; sign-up details, never a student&apos;s name, chats or work.
        </p>
      </div>
      {error && <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {info !== undefined && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">1. {info ? "Your key" : "Make your private key"}</CardTitle>
            <CardDescription>
              {info
                ? `Made ${new Date(info.created_at).toLocaleDateString()}. ${info.last_used_at ? `Last used ${new Date(info.last_used_at).toLocaleString()}.` : "Not used yet."}`
                : "The key works like a password. Don't share it, and don't paste it into a chat."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {secret && (
              <>
                <CopyRow label="Private key" value={secret} />
                <p className="text-sm text-muted-foreground">Copy it now. For safety, it can&apos;t be shown again.</p>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant={info ? "outline" : "default"} disabled={busy} onClick={make}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {info ? "Make a new key" : "Make a key"}
              </Button>
              {info && <Button variant="outline" disabled={busy} onClick={remove}>Disconnect</Button>}
            </div>
          </CardContent>
        </Card>
      )}
      {info && (
        <Card>
          <CardHeader><CardTitle className="text-xl">2. Add it to Claude</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <CopyRow label="Connector address" value={address} />
            <ol className="list-decimal space-y-2 pl-5">
              <li>Open <a className="text-primary hover:underline" href="https://claude.ai/customize/connectors" target="_blank" rel="noreferrer">Connectors in Claude</a>.</li>
              <li>Choose <strong>Add</strong>, then <strong>Add custom connector</strong>.</li>
              <li>Paste the address, name it StudyChalk, and continue.</li>
              <li>For sign-in, choose <strong>API key</strong> and paste your private key. Under <strong>Send as</strong>, pick <strong>x-api-key</strong>.</li>
              <li>Choose <strong>Add</strong>. Then ask Claude, &ldquo;How is StudyChalk doing this week?&rdquo;</li>
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
