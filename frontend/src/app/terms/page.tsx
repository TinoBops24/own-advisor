// Terms of use. DRAFT: [BRACKETS] need filling and legal review.

import type { Metadata } from "next";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";

export const metadata: Metadata = { title: "Terms of use · Buy or Rent Advisor" };

export default function TermsPage() {
  return (
    <PageShell title="Terms of use" intro="The rules for using Buy or Rent Advisor, in plain language.">
      <p className="rounded-xl border border-[#F5A623] bg-[#FFF6E5] p-4 !text-[15px] !leading-6">
        <strong>Draft.</strong> Items in [brackets] still need to be completed, and these terms need legal review
        before launch.
      </p>

      <h2>Who we are</h2>
      <p>
        Buy or Rent Advisor is run by [LEGAL NAME OF OPERATOR], [REGISTRATION NUMBER], [ADDRESS]. Contact: [EMAIL
        ADDRESS]. By using the service you agree to these terms.
      </p>

      <h2>What the service is</h2>
      <p>
        A free decision aid that compares buying and renting a home in South Africa, using the information you give us
        and fixed rules described in our <Link href="/methodology">methodology</Link>.
      </p>

      <h2>What it is not</h2>
      <ul>
        <li>
          <strong>Not financial advice.</strong> We are not a registered financial services provider. Our result is
          general information, not a recommendation suited to your full circumstances.
        </li>
        <li>
          <strong>Not a home-loan offer or approval.</strong> A bank decides what it will lend you, on its own terms.
        </li>
        <li>
          <strong>Estimates only.</strong> Figures depend on what you enter and on assumptions such as the prime
          lending rate. Real costs, rates and prices will differ.
        </li>
      </ul>
      <p>Speak to a registered financial adviser or your bank before making a decision.</p>

      <h2>Your responsibilities</h2>
      <ul>
        <li>Give information that is accurate to the best of your knowledge.</li>
        <li>Upload only bank statements that are yours or that you are allowed to share.</li>
        <li>Don&apos;t misuse the service, for example by trying to disrupt it or access other people&apos;s sessions.</li>
      </ul>

      <h2>Your information</h2>
      <p>
        Our <Link href="/privacy">privacy notice</Link> explains what we collect, who handles it and how quickly it is
        deleted.
      </p>

      <h2>Liability</h2>
      <p>
        We work to keep the service accurate and available, but provide it as is. To the extent the law allows,
        we are not liable for decisions you make or losses you suffer from relying on its results. Nothing in these
        terms limits rights you have under the Consumer Protection Act. [LEGAL REVIEW: CONFIRM WORDING.]
      </p>

      <h2>Changes and governing law</h2>
      <p>
        We may update the service or these terms. The version on this page applies when you use the service. These
        terms are governed by the laws of South Africa. Last updated: [DATE].
      </p>
    </PageShell>
  );
}
