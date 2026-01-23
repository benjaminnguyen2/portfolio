import { title } from "process";
import "../../globals.css";

export const metadata = {
    title: "Benjamin Nguyen's Portfolio",
    description: "Welcome to my personal portfolio website!",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
    return (
    <html>
        <body>
            {children}
        </body>
    </html>
    );
}
