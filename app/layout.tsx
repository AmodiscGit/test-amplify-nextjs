export const metadata = {
  title: 'Test Amplify',
  description: 'Test if Amplify works',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
