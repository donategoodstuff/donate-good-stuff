import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'

/** Narrow centered card for sign-in, sign-up, password and invite pages. */
export function AuthCard(props: {
  title: string
  description?: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <Card className="tool-ui mx-auto w-full max-w-sm">
      <CardHeader>
        <CardTitle>{props.title}</CardTitle>
        {props.description && (
          <CardDescription>{props.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>{props.children}</CardContent>
      {props.footer && (
        <CardFooter className="text-sm text-muted-foreground">
          {props.footer}
        </CardFooter>
      )}
    </Card>
  )
}
