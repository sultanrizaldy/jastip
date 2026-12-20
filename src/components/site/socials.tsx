import { IconInstagram, IconTikTok } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import type { PublicSettings } from "@/lib/queries/settings";

type Social = PublicSettings["social"];

/**
 * Tombol pil sosial (DESIGN 4.8). Handle kosong berarti disembunyikan.
 * Selama `is_placeholder`, handle diberi label "contoh" dan tidak ditautkan.
 */
export function SocialButtons({
  social,
  tone = "light",
  className,
}: {
  social: Social;
  tone?: "light" | "dark";
  className?: string;
}) {
  const items = [
    {
      key: "instagram",
      name: "Instagram",
      handle: social.instagram,
      Icon: IconInstagram,
      base: "https://instagram.com/",
    },
    {
      key: "tiktok",
      name: "TikTok",
      handle: social.tiktok,
      Icon: IconTikTok,
      base: "https://tiktok.com/@",
    },
  ].filter((i) => i.handle);
  if (items.length === 0) return null;
  const pill = cn(
    "rounded-pill inline-flex min-h-12 items-center gap-2.5 border px-5 text-[14px] font-semibold",
    tone === "light"
      ? "border-ink text-ink hover:bg-ink hover:text-white"
      : "border-white text-white hover:bg-white hover:text-ink",
  );
  return (
    <ul className={cn("flex flex-wrap justify-center gap-3 md:justify-start", className)}>
      {items.map(({ key, name, handle, Icon, base }) => (
        <li key={key}>
          {social.is_placeholder ? (
            <span className={cn(pill, "cursor-default hover:bg-transparent hover:text-inherit")}>
              <Icon size={18} />
              {name} <span className="font-normal">@{handle} (contoh)</span>
            </span>
          ) : (
            <a href={`${base}${handle}`} target="_blank" rel="noopener noreferrer" className={pill}>
              <Icon size={18} />
              {name} <span className="font-normal">@{handle}</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
