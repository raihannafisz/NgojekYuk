"use client";

import React, { useEffect, useState } from "react";
import { Send, X } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatMsg {
  id: string;
  message: string;
  senderId: string;
}

interface OrderChatSheetProps {
  orderId: string;
  title: string;
  currentUserId?: string;
  open: boolean;
  onClose: () => void;
}

export function OrderChatSheet({
  orderId,
  title,
  currentUserId,
  open,
  onClose,
}: OrderChatSheetProps) {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatText, setChatText] = useState("");

  useEffect(() => {
    if (!open || !orderId) return;
    const loadChat = async () => {
      const res = await fetch(`/api/orders/${orderId}/chat`);
      if (res.ok) {
        const d = await res.json();
        setMessages(d.messages || []);
      }
    };
    loadChat();
    const t = setInterval(loadChat, 2000);
    return () => clearInterval(t);
  }, [open, orderId]);

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    const text = chatText;
    setChatText("");
    const res = await fetch(`/api/orders/${orderId}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
    });
    if (res.ok) {
      const d = await res.json();
      setMessages((prev) => [...prev, d.message]);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} overlay>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-extrabold">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="h-56 overflow-y-auto space-y-2 mb-3 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-12">
            Belum ada pesan. Mulai percakapan!
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === currentUserId;
            return (
              <div
                key={m.id}
                className={`flex ${mine ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs ${
                    mine
                      ? "bg-emerald-600 text-white rounded-br-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-bl-sm"
                  }`}
                >
                  {m.message}
                </div>
              </div>
            );
          })
        )}
      </div>
      <form onSubmit={sendChat} className="flex gap-2">
        <Input
          placeholder="Tulis pesan..."
          value={chatText}
          onChange={(e) => setChatText(e.target.value)}
          className="h-10 text-xs"
        />
        <Button type="submit" size="icon" className="shrink-0">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </BottomSheet>
  );
}
