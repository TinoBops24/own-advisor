// Privacy notice. DRAFT: facts reflect the code as of Nov 2026; [BRACKETS] need filling and legal review.

import type { Metadata } from "next";
import PageShell from "@/components/layout/PageShell";

export const metadata: Metadata = { title: "Privacy notice · Buy or Rent Advisor" };

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy notice" intro="What we collect, why, who handles it, and how quickly it's deleted.">
      <p className="rounded-xl border border-[#F5A623] bg-[#FFF6E5] p-4 !text-[15px] !leading-6">
        <strong>Draft.</strong> Items in [brackets] still need to be completed, and this notice needs legal review
        before launch.
      </p>

      <h2>Who we are</h2>
      <p>
        Buy or Rent Advisor is run by [LEGAL NAME OF OPERATOR], the responsible party under the Protection of Personal
        Information Act (POPIA). Information officer: [NAME]. Contact: [EMAIL ADDRESS].
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Your answers:</strong> take-home pay, living costs, savings, debts, the home price you have in mind,
          what you pay for housing now, how long you plan to stay, job and city stability, and your attitude to risk.
        </li>
        <li>
          <strong>A bank statement, if you choose to add one:</strong> we extract the transaction dates, descriptions
          and amounts, and the period the statement covers.
        </li>
        <li>
          <strong>Your results:</strong> the scores, verdict and explanation we produce.
        </li>
      </ul>
      <p>
        We don&apos;t ask for your name, email address, ID number or bank login, and you don&apos;t need an account.
        We don&apos;t use advertising or analytics cookies.
      </p>

      <h2>Why we use it</h2>
      <p>
        Only to produce your buy-or-rent result and show it to you. We don&apos;t sell it, use it for marketing, or
        build a profile of you.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>
          <strong>The statement file itself:</strong> held in temporary storage only while it&apos;s being read, then
          deleted straight away.
        </li>
        <li>
          <strong>Your answers, extracted transactions and results:</strong> deleted once they are more than 2 hours
          old. The clean-up runs whenever a new assessment starts, so some data can last a little longer than 2 hours
          on a quiet day.
        </li>
      </ul>

      <h2>Who else handles it</h2>
      <p>We use these service providers (operators) to run the service:</p>
      <ul>
        <li>
          <strong>Microsoft Azure:</strong> runs our servers and database, holds statement files temporarily, and reads
          statements with Azure AI Document Intelligence. Region: [AZURE REGION].
        </li>
        <li>
          <strong>Cohere:</strong> an AI provider. It receives transaction descriptions our own rules can&apos;t
          classify, and your answers and result figures so it can write your explanation. [CONFIRM COHERE&apos;S DATA
          RETENTION AND LOCATION.]
        </li>
        <li>
          <strong>Vercel:</strong> hosts this website.
        </li>
      </ul>
      <p>
        Some of these providers may process information outside South Africa. [CONFIRM THE SAFEGUARDS RELIED ON UNDER
        SECTION 72 OF POPIA.]
      </p>

      <h2>Security</h2>
      <p>
        Information travels over encrypted connections, and access to our systems is limited to what&apos;s needed to
        run the service. [ADD ANY FURTHER MEASURES.]
      </p>

      <h2>Your rights</h2>
      <p>
        Under POPIA you can ask what information we hold about you, ask us to correct or delete it, and object to how
        it&apos;s used. Because we don&apos;t collect your name or contact details, we can only find your session
        while it still exists (up to about 2 hours) and if you send us the web address of your results page.
        Contact [EMAIL ADDRESS].
      </p>
      <p>
        You can also complain to the Information Regulator:{" "}
        <a href="https://inforegulator.org.za" rel="noopener noreferrer">
          inforegulator.org.za
        </a>
        .
      </p>

      <h2>Changes</h2>
      <p>If we change this notice, we&apos;ll update it here. Last updated: [DATE].</p>
    </PageShell>
  );
}
