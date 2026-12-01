import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface RoutePlaceholderProps {
  title: string;
  description: string;
}

export function RoutePlaceholder({ title, description }: RoutePlaceholderProps) {
  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-subtle-foreground">
            Route foundation ready. Feature view implementation is wired in the next stage.
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
