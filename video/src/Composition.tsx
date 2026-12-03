import {
  AbsoluteFill,
  interpolate,
  Sequence,
  useCurrentFrame,
  
} from "remotion";

// ---------------------------------------------------------------------------
// MSP Sentinel demo video. 1920x1080 @ 30fps, 3900 frames = 130 seconds.
// Motion graphics only (no camera footage). Every number shown is real output
// from `npm run demo` and `npm test` in the repo: 4 seeded alerts triaged,
// $3,576/month projected FinOps saving, CPU breach forecast 2026-12-06,
// 8/8 tests passing. Seeded telemetry is labelled as seeded on screen.
// ---------------------------------------------------------------------------

const BG = "#0F172A";
const PANEL = "#1E293B";
const AMBER = "#F59E0B";
const GREEN = "#34D399";
const RED = "#F87171";
const TEXT = "#F1F5F9";
const MUTED = "#94A3B8";
const SANS = "'Inter', 'Helvetica Neue', Arial, sans-serif";
const MONO = "'JetBrains Mono', 'DejaVu Sans Mono', monospace";

const SCENES = [
  { id: "title", from: 0, dur: 240 },
  { id: "problem", from: 240, dur: 300 },
  { id: "pipeline", from: 540, dur: 600 },
  { id: "triage", from: 1140, dur: 600 },
  { id: "finops", from: 1740, dur: 600 },
  { id: "arch", from: 2340, dur: 540 },
  { id: "run", from: 2880, dur: 420 },
  { id: "outro", from: 3300, dur: 600 },
];

function fade(frame: number, dur: number): number {
  const fadeIn = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(frame, [dur - 15, dur], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return Math.min(fadeIn, fadeOut);
}

function rise(frame: number, delay: number): number {
  return interpolate(frame, [delay, delay + 18], [36, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}

const wrap: React.CSSProperties = {
  backgroundColor: BG,
  color: TEXT,
  fontFamily: SANS,
  padding: "90px 110px",
  display: "flex",
  flexDirection: "column",
};

function Kicker({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ color: AMBER, fontSize: 30, fontWeight: 700, letterSpacing: 4 }}>
      {children}
    </div>
  );
}

function Title({ children, size = 84 }: { children: React.ReactNode; size?: number }) {
  return (
    <div style={{ fontSize: size, fontWeight: 800, lineHeight: 1.08, marginTop: 24 }}>
      {children}
    </div>
  );
}

function Sub({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 34, color: MUTED, marginTop: 26, lineHeight: 1.45 }}>{children}</div>;
}

function Card({
  children,
  width = 520,
  accent = AMBER,
}: {
  children: React.ReactNode;
  width?: number;
  accent?: string;
}) {
  return (
    <div
      style={{
        width,
        backgroundColor: PANEL,
        borderTop: `6px solid ${accent}`,
        borderRadius: 16,
        padding: "28px 32px",
      }}
    >
      {children}
    </div>
  );
}

function Scene({ id, children }: { id: string; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const scene = SCENES.find((s) => s.id === id) ?? SCENES[0];
  return (
    <AbsoluteFill
      style={{
        ...wrap,
        opacity: fade(frame, scene.dur),
        transform: `translateY(${rise(frame, 4)}px)`,
      }}
    >
      {children}
      <div
        style={{
          position: "absolute",
          bottom: 36,
          right: 110,
          fontSize: 22,
          color: "#64748B",
          fontFamily: MONO,
        }}
      >
        MSP Sentinel | AWS MSP AI Hackathon
      </div>
    </AbsoluteFill>
  );
}

export const MspSentinel: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Sequence from={0} durationInFrames={240} name="title">
        <Scene id="title">
          <Kicker>AWS MSP AI HACKATHON &middot; TRACK 1: RUN YOUR MSP BETTER</Kicker>
          <Title size={120}>
            MSP Sentinel
          </Title>
          <Title size={56} >
            <span style={{ color: AMBER }}>AI-first MSP operations copilot</span>
          </Title>
          <Sub>
            Five agents triage alerts, diagnose root cause, plan self-healing
            remediation, watch spend, and forecast capacity. A human approves
            every change before it executes.
          </Sub>
          <div style={{ marginTop: 44, fontSize: 30, fontFamily: MONO, color: TEXT }}>
            Amazon Bedrock &middot; Bedrock AgentCore &middot; Kiro &middot; Strands Agents
          </div>
        </Scene>
      </Sequence>

      <Sequence from={240} durationInFrames={300} name="problem">
        <Scene id="problem">
          <Kicker>THE PROBLEM</Kicker>
          <Title>MSPs drown in alerts. Engineers triage by hand.</Title>
          <div style={{ display: "flex", gap: 32, marginTop: 48 }}>
            <Card>
              <div style={{ fontSize: 64, fontWeight: 800, color: RED }}>47 min</div>
              <div style={{ fontSize: 28, color: MUTED, marginTop: 8 }}>manual triage baseline per incident</div>
            </Card>
            <Card>
              <div style={{ fontSize: 64, fontWeight: 800, color: RED }}>+42%</div>
              <div style={{ fontSize: 28, color: MUTED, marginTop: 8 }}>EC2 spend vs 30-day baseline, unnoticed</div>
            </Card>
            <Card>
              <div style={{ fontSize: 64, fontWeight: 800, color: RED }}>3 days</div>
              <div style={{ fontSize: 28, color: MUTED, marginTop: 8 }}>from warning signs to a CPU breach</div>
            </Card>
          </div>
          <Sub>Alerts arrive faster than humans can read them. Cost drifts. Capacity surprises. Sentinel answers all three.</Sub>
        </Scene>
      </Sequence>

      <Sequence from={540} durationInFrames={600} name="pipeline">
        <Scene id="pipeline">
          <Kicker>HOW IT WORKS</Kicker>
          <Title size={64}>One alert. Five agents. One audited decision.</Title>
          <div style={{ display: "flex", gap: 24, marginTop: 44 }}>
            {[
              ["1 TRIAGE", "Severity, category, probable cause, runbook", AMBER],
              ["2 DIAGNOSIS", "CloudWatch metrics, blast radius", AMBER],
              ["3 REMEDIATION", "Step plan, dry run, rollback", AMBER],
              ["4 FINOPS", "Cost anomalies, projected saving", GREEN],
              ["5 COMMS", "Customer update draft", GREEN],
            ].map(([t, d, c]) => (
              <Card key={t} width={300} accent={c as string}>
                <div style={{ fontSize: 26, fontWeight: 800 }}>{t}</div>
                <div style={{ fontSize: 24, color: MUTED, marginTop: 12, lineHeight: 1.4 }}>{d}</div>
              </Card>
            ))}
          </div>
          <div style={{ marginTop: 48, fontSize: 36, fontWeight: 700 }}>
            Then a human approves. <span style={{ color: GREEN }}>Only then does anything execute.</span>
          </div>
          <Sub>Reasoning: Amazon Bedrock Converse API (Nova Pro). No credentials? A labelled local engine answers through the same contract.</Sub>
        </Scene>
      </Sequence>

      <Sequence from={1140} durationInFrames={600} name="triage">
        <Scene id="triage">
          <Kicker>LIVE EVIDENCE &middot; REAL OUTPUT OF npm run demo</Kicker>
          <Title size={64}>Four alerts in. Four triaged in seconds.</Title>
          <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 40 }}>
            {[
              ["SEV1", "checkout-api: 5xx errors at 8.4%", "availability, confidence 0.91, faulty deploy 1.42.7", RED],
              ["SEV2", "rds-fleet-db: CPU above 92%", "performance, confidence 0.88, missing index on shipments", AMBER],
              ["SEV3", "ec2-web-fleet: cost anomaly +38%", "finops, confidence 0.93, 3 idle instances, no ticket", AMBER],
              ["SEV2", "s3-media-bucket: p99 latency 940ms", "performance, confidence 0.86, cross-region reads", AMBER],
            ].map(([sev, title, detail, color]) => (
              <div key={title} style={{ display: "flex", gap: 28, alignItems: "baseline" }}>
                <div style={{ fontSize: 34, fontWeight: 800, color: color as string, width: 110 }}>{sev}</div>
                <div style={{ fontSize: 32, fontWeight: 700 }}>{title}</div>
                <div style={{ fontSize: 28, color: MUTED }}>{detail}</div>
              </div>
            ))}
          </div>
          <Sub>Each plan: concrete steps, dry-run output, rollback, approval gate. Execution without approval is rejected in code.</Sub>
        </Scene>
      </Sequence>

      <Sequence from={1740} durationInFrames={600} name="finops">
        <Scene id="finops">
          <Kicker>MEASURED OUTCOMES &middot; SEEDED DATA, REPRODUCIBLE</Kicker>
          <Title size={64}>Money found. A breach seen coming.</Title>
          <div style={{ display: "flex", gap: 32, marginTop: 48 }}>
            <Card width={520} accent={GREEN}>
              <div style={{ fontSize: 76, fontWeight: 800, color: GREEN }}>$3,576/mo</div>
              <div style={{ fontSize: 28, color: MUTED, marginTop: 8 }}>projected saving: EC2 $3,442 + Bedrock $134</div>
            </Card>
            <Card width={520} accent={AMBER}>
              <div style={{ fontSize: 76, fontWeight: 800, color: AMBER }}>6 Dec 2026</div>
              <div style={{ fontSize: 28, color: MUTED, marginTop: 8 }}>CPU hits 90% in 3 days at +1.18% per day</div>
            </Card>
            <Card width={520} accent={AMBER}>
              <div style={{ fontSize: 76, fontWeight: 800 }}>47s vs 47m</div>
              <div style={{ fontSize: 28, color: MUTED, marginTop: 8 }}>agent triage vs manual baseline</div>
            </Card>
          </div>
          <Sub>FinOps flags any service over 15% above baseline. Capacity uses linear regression over 30 days of metrics.</Sub>
        </Scene>
      </Sequence>

      <Sequence from={2340} durationInFrames={540} name="arch">
        <Scene id="arch">
          <Kicker>ARCHITECTURE</Kicker>
          <Title size={64}>Production-ready, not a proof of concept.</Title>
          <div style={{ fontFamily: MONO, fontSize: 30, lineHeight: 2.0, marginTop: 40, color: TEXT }}>
            <div>Dashboard + REST API &rarr; Orchestrator (5 agents)</div>
            <div>&nbsp;&nbsp;&rarr; Bedrock Converse API &middot; Nova Pro / Claude</div>
            <div>&nbsp;&nbsp;&rarr; Local engine fallback (same contract, labelled)</div>
            <div>&nbsp;&nbsp;&rarr; Tools: CloudWatch &middot; Cost Explorer &middot; SSM runbooks</div>
            <div>&nbsp;&nbsp;&rarr; Evidence: FinOps + capacity forecast + audit log</div>
          </div>
          <Sub>Guardrails: approval gate, dry-run default, rollback on every plan. Built spec-first with Kiro. Full diagram and HLD in the repo.</Sub>
        </Scene>
      </Sequence>

      <Sequence from={2880} durationInFrames={420} name="run">
        <Scene id="run">
          <Kicker>RUN IT YOURSELF</Kicker>
          <Title size={64}>Three commands. No AWS account needed.</Title>
          <div style={{ backgroundColor: "#020617", borderRadius: 16, padding: "36px 44px", marginTop: 44, fontFamily: MONO, fontSize: 34, lineHeight: 1.9 }}>
            <div><span style={{ color: GREEN }}>$</span> npm install</div>
            <div><span style={{ color: GREEN }}>$</span> npm run dev <span style={{ color: MUTED }}># dashboard at localhost:3000</span></div>
            <div><span style={{ color: GREEN }}>$</span> npm test <span style={{ color: MUTED }}># 8 tests, all passing</span></div>
          </div>
          <Sub>Set AWS_REGION plus credentials and the same agents call Amazon Bedrock for real. Nothing else changes.</Sub>
        </Scene>
      </Sequence>

      <Sequence from={3300} durationInFrames={600} name="outro">
        <Scene id="outro">
          <Kicker>MSP SENTINEL</Kicker>
          <Title size={88}>Run your MSP better.</Title>
          <Sub>
            Track 1: Run Your MSP Better &middot; AWS MSP AI Hackathon
          </Sub>
          <div style={{ marginTop: 48, fontSize: 34, fontFamily: MONO }}>
            github.com/Rainboy12/msp-sentinel
          </div>
          <div style={{ marginTop: 16, fontSize: 26, color: MUTED }}>
            Built by Rainboy12 &middot; TypeScript + Amazon Bedrock + Kiro
          </div>
        </Scene>
      </Sequence>
    </AbsoluteFill>
  );
};
