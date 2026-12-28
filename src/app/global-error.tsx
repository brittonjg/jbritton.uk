"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import Button from "@/components/ui/Button";
import Container from "@/components/layout/Container";
import "@/styles/globals.css";

/**
 * Shown when rendering fails in the browser. It replaces the root layout, so
 * it has its own <html> and <body>, and no header, theme or web fonts.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    // React hands the error to this boundary, so the browser's own error
    // event never fires and it has to be reported by hand.
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <title>Something went wrong | James Britton</title>
        <main id="main-content">
          <Container>
            <section className="flex flex-col items-center justify-center py-24 text-center">
              <h1 className="font-display text-heading-1 text-text-primary">Something went wrong</h1>
              <p className="mt-4 text-body-large text-text-secondary">
                This page couldn&apos;t load. Reloading it may fix the problem.
              </p>
              <Button className="mt-6" onClick={() => window.location.reload()}>
                Reload page
              </Button>
            </section>
          </Container>
        </main>
      </body>
    </html>
  );
}
