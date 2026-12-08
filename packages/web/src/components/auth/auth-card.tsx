import { Paper, Stack, Typography } from "@mui/material";
import { ReactNode } from "react";

interface AuthCardProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

/**
 * Centered card shared by the sign-in and register pages.
 * @param props - card props
 * @param props.title - heading
 * @param props.subtitle - supporting text
 * @param props.children - form and links
 * @returns card
 */
export const AuthCard = ({ title, subtitle, children }: AuthCardProps): ReactNode => (
  <Paper sx={{ p: { xs: 3, sm: 4 }, maxWidth: 440, mx: "auto" }}>
    <Stack spacing={2}>
      <div>
        <Typography variant="h4" component="h1">
          {title}
        </Typography>
        <Typography color="text.secondary">{subtitle}</Typography>
      </div>
      {children}
    </Stack>
  </Paper>
);
