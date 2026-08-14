"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Tabs as TabsPrimitive } from "radix-ui"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        "group/tabs flex gap-2 data-[orientation=horizontal]:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-9 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "bg-muted",
        line: "gap-1 bg-transparent",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 group-data-[variant=default]/tabs-list:data-[state=active]:shadow-sm group-data-[variant=line]/tabs-list:data-[state=active]:shadow-none dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent",
        "data-[state=active]:bg-background data-[state=active]:text-foreground dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 dark:data-[state=active]:text-foreground",
        "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100",
        className
      )}
      {...props}
    />
  )
}

export interface TabIconItem {
  value: string
  label: string
  icon: LucideIcon
}

/**
 * Variante mobile des tabs classiques : mêmes TabsTrigger réels (même state Radix, donc
 * strictement le même comportement de sélection/contenu/clavier/ARIA que la TabsList
 * desktop) — seule la présentation change, en icônes rondes + libellé façon
 * "quickActions" du dashboard (voir src/app/(dashboard)/dashboard/page.tsx). N'affecte
 * jamais la logique de routage/permissions, qui reste portée par <Tabs>/<TabsContent>.
 * À faire cohabiter avec une TabsList classique masquée en `md:hidden` réciproque
 * (voir usages : `hidden md:flex` sur la TabsList desktop, `md:hidden` ici).
 */
function TabsIconList({
  items,
  className,
}: {
  items: TabIconItem[]
  className?: string
}) {
  return (
    <TabsList
      variant="line"
      className={cn(
        // La TabsList de base fixe une hauteur h-9 pour l'orientation horizontale
        // (tabsListVariants) — sans neutraliser explicitement cette même classe variant, les
        // cercles de 56px débordent d'une boîte de 36px et toutes les marges autour restent
        // calculées sur cette mauvaise hauteur (d'où le rendu "collé" au header/contenu).
        "md:hidden group-data-[orientation=horizontal]/tabs:h-auto mt-2 mb-3 w-full justify-start gap-4 overflow-x-auto px-1 pt-4 pb-3 bg-transparent",
        className
      )}
    >
      {items.map((item) => (
        <TabsTrigger
          key={item.value}
          value={item.value}
          className="group/tabicon h-auto w-16 shrink-0 flex-col gap-2 rounded-none border-none bg-transparent px-0 py-0 after:hidden data-[state=active]:bg-transparent data-[state=active]:shadow-none"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-data-[state=active]/tabicon:bg-primary group-data-[state=active]/tabicon:text-primary-foreground">
            <item.icon className="h-6 w-6" />
          </span>
          <span className="line-clamp-1 max-w-16 text-center text-[11px] font-medium text-foreground/70 group-data-[state=active]/tabicon:text-foreground">
            {item.label}
          </span>
        </TabsTrigger>
      ))}
    </TabsList>
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, TabsIconList, tabsListVariants }
