import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

/** Pop-up messages. Their look (light/dark colours and the Sabr icon) is set in styles.css. */
const Toaster = ({ ...props }: ToasterProps) => <Sonner className="toaster group" {...props} />;

export { Toaster };
