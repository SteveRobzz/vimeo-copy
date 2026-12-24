import Icon, { type IconName } from "./icons";

export type Privacy = "PUBLIC" | "UNLISTED" | "PRIVATE";

export const PRIVACY: Record<Privacy, { label: string; icon: IconName; desc: string }> = {
  PUBLIC: { label: "Public", icon: "public", desc: "Anyone can find and watch." },
  UNLISTED: { label: "Unlisted", icon: "link", desc: "Only people with the link." },
  PRIVATE: { label: "Private", icon: "lock", desc: "Only you can watch." },
};

export function PrivacyBadge({ privacy }: { privacy: Privacy }) {
  const p = PRIVACY[privacy];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-ink2">
      <Icon name={p.icon} size={14} />
      {p.label}
    </span>
  );
}
