import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Alert, AlertDescription } from '#/components/ui/alert'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'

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

export function Field(
  props: { label: string; name: string } & React.ComponentProps<typeof Input>,
) {
  const { label, name, ...rest } = props
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} {...rest} />
    </div>
  )
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <Alert variant="destructive">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  )
}

/** Read a <form> into a plain object of strings. */
export function formValues(form: HTMLFormElement) {
  return Object.fromEntries(
    [...new FormData(form).entries()].map(([k, v]) => [k, String(v)]),
  ) as Record<string, string>
}

/** Turn a thrown server-function error (e.g. a zod error) into one line. */
export function errorMessage(err: unknown) {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message)
      if (Array.isArray(parsed) && parsed[0]?.message)
        return String(parsed[0].message)
    } catch {
      // not JSON
    }
    return err.message
  }
  return 'Something went wrong.'
}
