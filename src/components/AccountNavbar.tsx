import SiteHeader, { ACCOUNT_LINKS } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/useAuth";

/** The account area's top bar is the landing page header, so moving between them feels like one place. */
export default function AccountNavbar() {
  const { profile } = useAuth();
  const who = profile?.display_name || profile?.email;

  return (
    <SiteHeader
      links={ACCOUNT_LINKS}
      sticky
      trailing={who ? <span className="lp-who" title={who}>{who}</span> : null}
    />
  );
}
