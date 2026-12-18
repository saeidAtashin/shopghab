import BrowseLink from "@/app/components/designs/BrowseLink";
import CatalogDesignCard from "@/app/components/designs/CatalogDesignCard";
import type { PublicBrowseSection } from "@/lib/catalog/logic";

type Props = {
  section: PublicBrowseSection;
  priceLabel: string;
  categoryNames: Record<string, string>;
};

const cardGridClass = "grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4";

function categoryName(ids: string[], names: Record<string, string>): string | undefined {
  for (const id of ids) {
    const name = names[id];
    if (name) return name;
  }
  return undefined;
}

export default function CatalogSectionPreview({ section, priceLabel, categoryNames }: Props) {
  return (
    <section aria-labelledby={`browse-section-${section.slug}`}>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`browse-section-${section.slug}`} className="truncate text-base font-black text-foreground">
            {section.title}
          </h2>
          <p className="text-xs text-muted">{section.count.toLocaleString("fa-IR")} طرح</p>
        </div>
        <BrowseLink href={section.href} showLoader className="shrink-0 text-xs font-bold text-[#C4C0FF] hover:underline">
          مشاهده همه
        </BrowseLink>
      </div>
      <div className={cardGridClass}>
        {section.designs.map((design, index) => (
          <CatalogDesignCard
            key={design.id}
            design={design}
            variant="storefront"
            priceLabel={priceLabel}
            categoryName={categoryName(design.categoryIds, categoryNames)}
            priority={index < 4}
          />
        ))}
      </div>
    </section>
  );
}
