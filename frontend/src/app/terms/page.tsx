// Terms of use. DRAFT: [BRACKETS] still need filling and legal review.

import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, Check, FileText, Info, Landmark } from "lucide-react";
import SitePage from "@/components/site/SitePage";

export const metadata: Metadata = { title: "Terms of use · Buy or Rent Advisor" };

const OPERATOR = "Tinomudai Bopoto";
const EMAIL = "tinomudai@gmail.com";

const TOC = [
  { id: "operator", label: "Who runs the service" },
  { id: "service", label: "What the service does" },
  { id: "not", label: "What the result is not" },
  { id: "you", label: "What you agree to when using it" },
  { id: "information", label: "How your information is handled" },
  { id: "liability", label: "Limits on our liability" },
  { id: "changes", label: "Changes to these terms and which law applies" },
];

// An item still to be filled in before launch
const Todo = ({ children }: { children: string }) => <span className="ph">[{children}]</span>;

function Section({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="sp-sec" id={id} aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`}>
        <span className="n">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function TermsPage() {
  return (
    <SitePage
      current="terms"
      title="Terms of use"
      intro="The rules for using Buy or Rent Advisor, in plain language. By using the service you agree to them."
      keys={[
        { label: "Cost to use", value: "Free" },
        { label: "Financial advice", value: "No" },
        { label: "Account needed", value: "None" },
        { label: "Governing law", value: "South Africa" },
      ]}
      toc={TOC}
    >
      <p className="draft">
        <Info className="ic" aria-hidden="true" />
        <span>
          <strong>Draft.</strong> Items in <span className="ph">[brackets]</span> still need to be completed, and these
          terms need legal review before launch.
        </span>
      </p>

      <Section id="operator" n={1} title="Who runs the service">
        <dl className="defs">
          <div><dt>Operator</dt><dd>{OPERATOR}</dd></div>
          <div><dt>Registration number</dt><dd><Todo>REGISTRATION NUMBER, IF ANY</Todo></dd></div>
          <div><dt>Address</dt><dd><Todo>ADDRESS</Todo></dd></div>
          <div><dt>Contact</dt><dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd></div>
        </dl>
      </Section>

      <Section id="service" n={2} title="What the service does">
        <p>
          It&apos;s a free decision aid that compares buying and renting a home in South Africa. It uses the
          information you give us and fixed rules, described in our <Link className="ext" href="/methodology">methodology</Link>.
        </p>
      </Section>

      <Section id="not" n={3} title="What the result is not">
        <div className="checks">
          <div className="check">
            <FileText className="ic" aria-hidden="true" />
            <h3>Not financial advice</h3>
            <p>We are not a registered financial services provider. The result is general information, not a recommendation suited to your full circumstances.</p>
          </div>
          <div className="check">
            <Landmark className="ic" aria-hidden="true" />
            <h3>Not a home-loan offer or approval</h3>
            <p>A bank decides what it will lend you, on its own terms.</p>
          </div>
          <div className="check">
            <Calculator className="ic" aria-hidden="true" />
            <h3>Estimates, not exact figures</h3>
            <p>Figures depend on what you enter and on assumptions such as the prime lending rate. Real costs, rates and prices will differ.</p>
          </div>
        </div>
        <p>Speak to a registered financial adviser or your bank before making a decision.</p>
      </Section>

      <Section id="you" n={4} title="What you agree to when using it">
        <ul className="excl">
          {[
            "Give information that is accurate to the best of your knowledge.",
            "Upload only bank statements that are yours or that you are allowed to share.",
            "Don't misuse the service, for example by trying to disrupt it or access other people's sessions.",
          ].map((item) => (
            <li key={item}><Check className="ic" aria-hidden="true" />{item}</li>
          ))}
        </ul>
      </Section>

      <Section id="information" n={5} title="How your information is handled">
        <p>
          Our <Link className="ext" href="/privacy">privacy notice</Link>{" "}
          explains what we collect, who handles it and how quickly it&apos;s deleted.
        </p>
      </Section>

      <Section id="liability" n={6} title="Limits on our liability">
        <p>
          We work to keep the service accurate and available, but provide it as is. To the extent the law allows, we
          are not liable for decisions you make or losses you suffer from relying on its results. Nothing in these
          terms limits rights you have under the Consumer Protection Act. <Todo>LEGAL REVIEW: CONFIRM WORDING</Todo>
        </p>
      </Section>

      <Section id="changes" n={7} title="Changes to these terms and which law applies">
        <dl className="defs">
          <div><dt>Changes</dt><dd>We may update the service or these terms. The version on this page applies when you use the service.</dd></div>
          <div><dt>Governing law</dt><dd>These terms are governed by the laws of South Africa.</dd></div>
          <div><dt>Last updated</dt><dd><Todo>DATE</Todo></dd></div>
        </dl>
      </Section>
    </SitePage>
  );
}
