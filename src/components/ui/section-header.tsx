import Link from "next/link";
import { cn } from "@/lib/utils";

export function SectionHeader({
    title,
    action,
    className,
}: {
    title: string;
    action?: { label: string; href: string };
    className?: string;
}) {
    return (
        <div className={cn("flex items-center justify-between mb-3", className)}>
            <h2 className="text-lg font-bold text-foreground">{title}</h2>
            {action && (
                <Link href={action.href} className="text-xs font-semibold text-primary hover:underline">
                    {action.label}
                </Link>
            )}
        </div>
    );
}
