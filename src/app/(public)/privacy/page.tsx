import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { A, DataTable, LegalPage, List, Mail, P, Section } from "@/components/legal";
import { DPO_EMAIL, SITE_URL } from "@/lib/constants";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "How tinig labs notebook handles SLP accounts and patient recordings.",
  alternates: { canonical: `${SITE_URL}/privacy` },
};

// Keep in sync with src/db/schema.ts.
const DATA = [
  {
    what: "Your email (and name, clinic and PRC no. if you requested access in the closed beta)",
    when: "You sign up or sign in",
    why: "To run your account and send sign-in codes",
    kept: "Until you delete your account",
  },
  {
    what: "Patient details, notes, labels",
    when: "You add them",
    why: "To organise your caseload",
    kept: "Until you or your patient ask to delete them. End-to-end encrypted; we can't open them",
  },
  {
    what: "Patient voice recordings",
    when: "You record or import audio",
    why: "To review speech and track progress",
    kept: "Until deleted. End-to-end encrypted on your device before upload",
  },
  {
    what: "IPA transcriptions",
    when: "You tap Transcribe",
    why: "To suggest a phonetic transcription",
    kept: "With the recording, end-to-end encrypted. Only the model sees the audio, in memory, and keeps nothing",
  },
  {
    what: "Device list and security log",
    when: "You sign in, export, delete or transcribe",
    why: "To let you sign out lost devices and to investigate incidents",
    kept: "Device list until removed; log for 3 years. Never contains patient content",
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy notice"
      lede={
        <>
          The <Brand /> notebook holds health information about your patients. This page explains what we hold, how
          it&apos;s protected, and the choices you have.
        </>
      }
      summary={<DataTable rows={DATA} note="Sign-in cookies only. No analytics, no ads, and no selling or sharing of data." />}
    >
      <Section id="roles" title="Who is responsible">
        <P>
          Under the Data Privacy Act of 2012 (RA 10173), you, the speech-language pathologist, are the personal
          information controller for your patients&apos; data. <Brand /> is your personal information processor: we
          store and process it only to run the notebook for you, as set out in the <A href="/terms">Terms</A>.
        </P>
        <P>Patient health information and recordings are sensitive personal information under the Act.</P>
      </Section>

      <Section id="consent" title="Patient consent">
        <P>
          Before you record a patient, you confirm that the patient, or for a minor a parent or guardian, has given
          informed consent. The notebook records who gave consent and when. Collect only what you need for therapy.
        </P>
      </Section>

      <Section id="security" title="How it’s protected">
        <List>
          <li>
            End-to-end encrypted: everything is encrypted with AES-256-GCM on your device, before it is stored or
            synced, with a notebook key that exists only on your devices. We never have it.
          </li>
          <li>
            A new device gets the key from one of your signed-in devices, which you approve with a code. If you lose
            every device, your recovery key (shown once, when you set up) is the only way back in. We can&apos;t reset it.
          </li>
          <li>Our database and file storage hold only ciphertext. Audio is never public and has no shareable link.</li>
          <li>All traffic uses HTTPS (TLS). Sign-in uses one-time email codes; there are no passwords to leak.</li>
          <li>Only you can sign in to your account. You can sign out lost devices, which wipes their local copy.</li>
          <li>Access, exports, transcriptions and deletions are logged, without patient content.</li>
        </List>
        <P>
          When you ask for a transcription, your device seals that clip so that only the IPA model service can open
          it. Our servers pass it along without being able to read it. The model opens it in memory, sends the IPA
          back sealed so only your devices can read it, and keeps nothing.
        </P>
        <P>
          What our servers can still see: that you have patients, recordings and labels (not what they say), which
          recording belongs to which patient, when things changed, audio file sizes, transcription status, and your
          devices&apos; browser and operating system. The app&apos;s code is served by us, so you rely on us to serve
          honest code; it is open source so anyone can check it.
        </P>
      </Section>

      <Section id="providers" title="Who else handles it">
        <List>
          <li>Cloudflare runs the app and stores encrypted audio (Workers, R2, Asia-Pacific).</li>
          <li>Neon stores encrypted records and sign-in accounts in Singapore (AWS ap-southeast-1).</li>
          <li>
            Modal runs the IPA model in the United States. It receives only the clips you send for transcription,
            sealed to the model, opens them in memory, keeps nothing, and logs no audio.
          </li>
          <li>Microsoft Azure Communication Services sends sign-in and access emails.</li>
        </List>
        <P>
          Some of these are outside the Philippines. We bind them to protect the data at least as well as Philippine
          law requires.
        </P>
      </Section>

      <Section id="rights" title="Your rights and your patients’ rights">
        <List>
          <li>See, correct or delete any record in the app at any time.</li>
          <li>Export everything (audio, IPA, notes) as a ZIP from Settings, even offline.</li>
          <li>Delete your account: we erase audio, records and key data. We never had your key, so backups can&apos;t be read.</li>
        </List>
        <P>
          Patients or guardians should contact their SLP first. You can also reach our data protection officer at{" "}
          <Mail to={DPO_EMAIL} />, or complain to the <A href="https://privacy.gov.ph">National Privacy Commission</A>.
        </P>
      </Section>

      <Section id="breach" title="If something goes wrong">
        <P>
          If a breach puts personal data at risk, we will notify affected users and the National Privacy Commission
          within 72 hours of finding out, as NPC Circular 16-03 requires.
        </P>
      </Section>

      <Section id="changes" title="Changes">
        <P>We&apos;ll update the date at the top and email you before any change that affects how patient data is handled.</P>
      </Section>

      <Section id="contact" title="Contact">
        <P>
          Data protection officer: <Mail to={DPO_EMAIL} />. Everything else: <Mail />.
        </P>
      </Section>
    </LegalPage>
  );
}
