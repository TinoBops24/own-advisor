// Privacy notice. DRAFT: facts reflect the code as of Nov 2026; [BRACKETS] still need filling and legal review.

import type { Metadata } from "next";
import {
  ClipboardList,
  Cookie,
  FileUp,
  Globe,
  Info,
  Minus,
  Server,
  Sparkles,
  Tags,
  Trash2,
  UserX,
} from "lucide-react";
import SitePage from "@/components/site/SitePage";

export const metadata: Metadata = { title: "Privacy notice · Buy or Rent Advisor" };

const OPERATOR = "Tinomudai Bopoto";
const EMAIL = "tinomudai@gmail.com";

const TOC = [
  { id: "journey", label: "What happens to your data, step by step" },
  { id: "collect", label: "What we collect and what we never ask for" },
  { id: "why", label: "Why we use your data" },
  { id: "retention", label: "How long we keep each kind of data" },
  { id: "providers", label: "Service providers that handle your data" },
  { id: "security", label: "How we keep your data secure" },
  { id: "rights", label: "Your rights and how to use them" },
  { id: "responsible", label: "Who is responsible for your data" },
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

const Mail = () => <a href={`mailto:${EMAIL}`}>{EMAIL}</a>;

export default function PrivacyPage() {
  return (
    <SitePage
      current="privacy"
      title="What happens to your data"
      intro="What we collect, why we need it, who handles it, and how quickly it's deleted. This is our privacy notice under the Protection of Personal Information Act (POPIA)."
      keys={[
        { label: "Answers and results deleted after", value: <>2 <small>hours</small></> },
        { label: "Bank statement file deleted", value: "Once read" },
        { label: "Account or sign-up needed", value: "None" },
        { label: "Advertising or analytics cookies", value: "None" },
      ]}
      toc={TOC}
    >
      <p className="draft">
        <Info className="ic" aria-hidden="true" />
        <span>
          <strong>Draft.</strong> Items in <span className="ph">[brackets]</span> still need to be completed, and this
          notice needs legal review before launch.
        </span>
      </p>

      <Section id="journey" n={1} title="What happens to your data, step by step">
        <p>From your first answer to deletion, this is everything that happens to the information you give us.</p>
        <ol className="flow kept-col">
          <li>
            <ClipboardList className="ic" aria-hidden="true" />
            <div><h3>You answer the questions</h3><p>Your answers are saved to a session that has no name, email address or account attached to it.</p></div>
            <p className="kept">Answers<b>2 hours</b></p>
          </li>
          <li>
            <FileUp className="ic" aria-hidden="true" />
            <div><h3>You add a bank statement, if you choose to</h3><p>The PDF is held in temporary storage while Azure AI Document Intelligence reads it, then deleted straight away.</p></div>
            <p className="kept">The file<b>Deleted once read</b></p>
          </li>
          <li>
            <Tags className="ic" aria-hidden="true" />
            <div>
              <h3>We save and sort the transactions</h3>
              <p>We keep each transaction&apos;s date, description and amount. Our own rules sort them; descriptions the rules can&apos;t place, at most 8 per statement, are sent to Google&apos;s Gemini AI to label.</p>
            </div>
            <p className="kept">Transactions<b>2 hours</b></p>
          </li>
          <li>
            <Sparkles className="ic" aria-hidden="true" />
            <div>
              <h3>We produce your result and explanation</h3>
              <p>Fixed rules calculate your score and verdict. Gemini receives your answers and the result figures to write the explanation, and your questions when you use the results chat.</p>
            </div>
            <p className="kept">Results<b>2 hours</b></p>
          </li>
          <li className="gone">
            <Trash2 className="ic" aria-hidden="true" />
            <div>
              <h3>Your session is deleted</h3>
              <p>Answers, transactions and results are removed once they&apos;re more than 2 hours old. The clean-up runs when a new assessment starts, so on a quiet day some data can last a little longer.</p>
            </div>
          </li>
        </ol>
      </Section>

      <Section id="collect" n={2} title="What we collect and what we never ask for">
        <dl className="defs">
          <div>
            <dt>Your answers</dt>
            <dd>Take-home pay, living costs, savings, debts, the home price you have in mind, what you pay for housing now, how long you plan to stay, your job type, and how you&apos;d handle a rate rise.</dd>
          </div>
          <div><dt>A bank statement, if you add one</dt><dd>The transaction dates, descriptions and amounts, and the period the statement covers.</dd></div>
          <div><dt>Your results</dt><dd>The scores, verdict and explanation we produce, and any questions you ask in the results chat.</dd></div>
        </dl>
        <div className="never">
          <h3><UserX className="ic" aria-hidden="true" />We never ask for</h3>
          <ul>
            {["Your name", "Your email address", "Your ID number", "Your bank login", "An account or password"].map((item) => (
              <li key={item}><Minus className="ic" aria-hidden="true" />{item}</li>
            ))}
            <li><Cookie className="ic" aria-hidden="true" />Advertising or analytics cookies</li>
          </ul>
        </div>
      </Section>

      <Section id="why" n={3} title="Why we use your data">
        <p>Only to produce your buy-or-rent result and show it to you. We don&apos;t sell it, use it for marketing, or build a profile of you.</p>
      </Section>

      <Section id="retention" n={4} title="How long we keep each kind of data">
        <div className="tbl-wrap" style={{ marginTop: 20 }}>
          <table className="keep">
            <thead><tr><th>Data</th><th>Kept for</th></tr></thead>
            <tbody>
              <tr><td>The bank statement file</td><td>Deleted once read</td></tr>
              <tr><td>Your answers</td><td>2 hours</td></tr>
              <tr><td>Transactions taken from your statement</td><td>2 hours</td></tr>
              <tr><td>Your result, explanation and chat</td><td>2 hours</td></tr>
            </tbody>
          </table>
        </div>
        <p>Data is removed once it&apos;s more than 2 hours old. The clean-up runs whenever a new assessment starts, so some data can last a little longer on a quiet day.</p>
      </Section>

      <Section id="providers" n={5} title="Service providers that handle your data">
        <p>These companies (operators, under POPIA) run parts of the service for us.</p>
        <div className="providers">
          <div className="provider">
            <Server className="ic" aria-hidden="true" />
            <h3>Microsoft Azure</h3>
            <p className="role">Servers, database and statement reading</p>
            <p className="what">Runs our servers and database, holds statement files while they&apos;re read, and reads them with Azure AI Document Intelligence.</p>
            <p className="where">Region: <Todo>AZURE REGION</Todo></p>
          </div>
          <div className="provider">
            <Sparkles className="ic" aria-hidden="true" />
            <h3>Google Gemini</h3>
            <p className="role">AI provider, through the Gemini API</p>
            <p className="what">Receives transaction descriptions our rules can&apos;t sort, and your answers and result figures to write your explanation and answer your questions.</p>
            <p className="where"><Todo>CONFIRM GOOGLE&apos;S DATA RETENTION AND LOCATION FOR THE GEMINI API</Todo></p>
          </div>
          <div className="provider">
            <Globe className="ic" aria-hidden="true" />
            <h3>Vercel</h3>
            <p className="role">Website hosting</p>
            <p className="what">Hosts this website and delivers its pages to your browser.</p>
          </div>
        </div>
        <p>
          Some of these providers may process information outside South Africa.{" "}
          <Todo>CONFIRM THE SAFEGUARDS RELIED ON UNDER SECTION 72 OF POPIA</Todo>
        </p>
      </Section>

      <Section id="security" n={6} title="How we keep your data secure">
        <p>
          Information travels over encrypted connections, and access to our systems is limited to what&apos;s needed to
          run the service. <Todo>ADD ANY FURTHER MEASURES</Todo>
        </p>
      </Section>

      <Section id="rights" n={7} title="Your rights and how to use them">
        <p>Under POPIA you can:</p>
        <ul className="rights">
          <li><b>Ask what we hold</b>See the information we have about you.</li>
          <li><b>Correct or delete it</b>Ask us to fix it or remove it.</li>
          <li><b>Object to its use</b>Ask us to stop using it.</li>
        </ul>
        <div className="howto">
          <h3>How to make a request</h3>
          <ol>
            <li>Copy the web address of your results page. Because we don&apos;t collect your name or contact details, it&apos;s the only way we can find your session.</li>
            <li>Email it to <Mail /> within about 2 hours, before your session is deleted.</li>
          </ol>
        </div>
        <p>
          You can also complain to the Information Regulator at{" "}
          <a className="ext" href="https://inforegulator.org.za" rel="noopener noreferrer">inforegulator.org.za</a>.
        </p>
      </Section>

      <Section id="responsible" n={8} title="Who is responsible for your data">
        <dl className="defs">
          <div><dt>Responsible party</dt><dd>{OPERATOR}, under the Protection of Personal Information Act</dd></div>
          <div><dt>Information officer</dt><dd>{OPERATOR}</dd></div>
          <div><dt>Contact</dt><dd><Mail /></dd></div>
          <div><dt>Changes to this notice</dt><dd>We&apos;ll update this page if anything changes. Last updated <Todo>DATE</Todo>.</dd></div>
        </dl>
      </Section>
    </SitePage>
  );
}
