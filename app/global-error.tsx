"use client"

import Link from "next/link"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          background: "#f6faf6",
          color: "#162b20",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <main
          role="alert"
          style={{
            width: "100%",
            maxWidth: "520px",
            borderRadius: "16px",
            border: "1px solid #f6d5d5",
            background: "#ffffff",
            padding: "32px",
            textAlign: "center",
          }}
        >
          <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700 }}>
            Something went wrong
          </h1>
          <p style={{ margin: "12px 0 0", fontSize: "13px", color: "#7a8b80" }}>
            We couldn&apos;t load GreenBasket. Please try again in a moment.
          </p>
          {error.digest && (
            <p style={{ margin: "10px 0 0", fontSize: "11px", color: "#7a8b80" }}>
              Reference ID: {error.digest}
            </p>
          )}
          <button
            onClick={reset}
            style={{
              marginTop: "24px",
              borderRadius: "10px",
              border: 0,
              background: "#14532d",
              color: "#ffffff",
              padding: "10px 20px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
            }}
            type="button"
          >
            Try again
          </button>
          <Link
            href="/"
            style={{
              display: "inline-block",
              marginTop: "16px",
              color: "#14532d",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            Back to home
          </Link>
        </main>
      </body>
    </html>
  )
}
