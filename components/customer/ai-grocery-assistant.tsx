"use client"

import {
  Bot,
  Loader2,
  MessageCircle,
  Send,
  ShoppingBasket,
  X,
} from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"

import { sendGeneralChatMessage } from "@/lib/chat-api.ts"

type ChatEntry = {
  id: number
  role: "user" | "assistant"
  text: string
}

const GREETING =
  "Hello! I'm your GreenBasket AI Assistant. How can I help you today?"
const SUGGESTIONS = ["Best offers", "Healthy options", "Delivery info"]

export function AiGroceryAssistant() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatEntry[]>([
    { id: 0, role: "assistant", text: GREETING },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const nextId = useRef(1)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const messagesEnd = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (isOpen) {
      messagesEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
      inputRef.current?.focus()
    }
  }, [isOpen, messages, isLoading])

  useEffect(() => {
    if (!isOpen) {
      return
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen])

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current)
      }
    }
  }, [])

  function showErrorToast(message: string) {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current)
    }
    setToast(message)
    toastTimer.current = setTimeout(() => setToast(null), 4500)
  }

  async function sendMessage(rawText: string) {
    const text = rawText.trim()
    if (!text || isLoading) {
      return
    }

    setMessages((current) => [
      ...current,
      { id: nextId.current++, role: "user", text },
    ])
    setInput("")
    setIsLoading(true)

    try {
      const reply = await sendGeneralChatMessage(text)
      setMessages((current) => [
        ...current,
        { id: nextId.current++, role: "assistant", text: reply },
      ])
    } catch (error) {
      showErrorToast(
        error instanceof Error
          ? error.message
          : "Could not reach the assistant. Please try again.",
      )
    } finally {
      setIsLoading(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(input)
  }

  return (
    <>
      <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
        {isOpen && (
          <section
            aria-label="AI Grocery Assistant chat"
            className="flex max-h-[min(32rem,calc(100svh-7rem))] w-[calc(100vw-2rem)] max-w-[24rem] flex-col overflow-hidden rounded-3xl border border-[#dcebdd] bg-[#f8fcf8] shadow-[0_20px_50px_rgba(20,83,45,0.18)]"
            id="ai-grocery-assistant-panel"
          >
            <header className="flex items-center gap-3 bg-gradient-to-r from-[#14532d] to-[#1f7a42] px-4 py-3.5 text-white">
              <span className="relative grid size-10 shrink-0 place-items-center rounded-2xl bg-white/15">
                <Bot aria-hidden="true" size={22} strokeWidth={1.8} />
                <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-[#fff5df] text-[#d97706]">
                  <ShoppingBasket aria-hidden="true" size={11} />
                </span>
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[14px] leading-tight font-bold">
                  AI Grocery Assistant
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/80">
                  <span className="size-1.5 rounded-full bg-[#86efac]" />
                  Ask about fresh picks &amp; offers
                </p>
              </div>
              <button
                aria-label="Close chat"
                className="grid size-8 shrink-0 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                onClick={() => setIsOpen(false)}
                type="button"
              >
                <X aria-hidden="true" size={17} />
              </button>
            </header>

            <div
              aria-label="Conversation with the AI Grocery Assistant"
              aria-live="polite"
              className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
              role="log"
            >
              {messages.map((entry) => (
                <div
                  className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}
                  key={entry.id}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap ${
                      entry.role === "user"
                        ? "rounded-br-sm bg-[#14532d] text-white"
                        : "rounded-bl-sm border border-[#e6eee7] bg-white text-[#1b3023] shadow-[0_2px_10px_rgba(20,83,45,0.04)]"
                    }`}
                  >
                    <span className="sr-only">
                      {entry.role === "user" ? "You: " : "AI Assistant: "}
                    </span>
                    {entry.text}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#e6eee7] bg-white px-3.5 py-2.5 text-[12px] text-[#617267]">
                    <Loader2
                      aria-hidden="true"
                      className="animate-spin"
                      size={14}
                    />
                    <span>Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEnd} />
            </div>

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 px-4 pb-2">
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    className="rounded-full border border-[#d8ebdc] bg-[#eef8ef] px-3 py-1.5 text-[11px] font-semibold text-[#14532d] transition-colors hover:bg-[#dff1e2] disabled:opacity-50"
                    disabled={isLoading}
                    key={suggestion}
                    onClick={() => void sendMessage(suggestion)}
                    type="button"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            <form
              className="m-3 mt-1 flex items-center gap-2 rounded-full border border-[#e0eae1] bg-white py-1.5 pr-1.5 pl-4 transition-colors focus-within:border-[#65a878] focus-within:ring-3 focus-within:ring-[#14532d]/10"
              onSubmit={handleSubmit}
            >
              <label className="sr-only" htmlFor="ai-assistant-input">
                Ask anything
              </label>
              <input
                className="h-9 min-w-0 flex-1 bg-transparent text-[13px] text-[#162b20] outline-none placeholder:text-[#9aa99f] disabled:opacity-60"
                disabled={isLoading}
                id="ai-assistant-input"
                maxLength={4000}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask anything..."
                ref={inputRef}
                value={input}
              />
              <button
                aria-label="Send message"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-[#15803d] text-white transition-colors hover:bg-[#14532d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d] disabled:opacity-50"
                disabled={isLoading || !input.trim()}
                type="submit"
              >
                {isLoading ? (
                  <Loader2
                    aria-hidden="true"
                    className="animate-spin"
                    size={16}
                  />
                ) : (
                  <Send aria-hidden="true" size={16} />
                )}
              </button>
            </form>
          </section>
        )}

        <button
          aria-controls={isOpen ? "ai-grocery-assistant-panel" : undefined}
          aria-expanded={isOpen}
          aria-label={isOpen ? "Minimize AI Grocery Assistant" : "Open AI Grocery Assistant"}
          className="grid size-14 place-items-center rounded-full bg-[#15803d] text-white shadow-[0_10px_28px_rgba(20,83,45,0.28)] transition-all hover:-translate-y-0.5 hover:bg-[#14532d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532d]"
          onClick={() => setIsOpen((current) => !current)}
          type="button"
        >
          {isOpen ? (
            <X aria-hidden="true" size={23} />
          ) : (
            <MessageCircle aria-hidden="true" size={24} />
          )}
        </button>
      </div>

      {toast && (
        <div
          aria-live="assertive"
          className="fixed top-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-105 items-start gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[#b42318] shadow-lg"
          role="alert"
        >
          <p className="flex-1 text-[12px] font-semibold">{toast}</p>
          <button
            aria-label="Dismiss notification"
            className="rounded p-0.5 opacity-70 hover:opacity-100"
            onClick={() => setToast(null)}
            type="button"
          >
            <X aria-hidden="true" size={15} />
          </button>
        </div>
      )}
    </>
  )
}
