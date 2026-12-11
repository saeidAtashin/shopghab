import {
  Home,
  Images,
  PackageSearch,
  PenLine,
  type LucideProps,
} from "lucide-react";

type NavIconProps = LucideProps & {
  href: string;
};

export function NavItemIcon({ href, ...props }: NavIconProps) {
  switch (href) {
    case "/":
      return <Home {...props} />;

    case "/designs":
      return <Images {...props} />;

    case "/create":
      return <PenLine {...props} />;

    case "/tracking":
      return <PackageSearch {...props} />;

    default:
      return null;
  }
}
