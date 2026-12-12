import { Box, Button, Card, CardActionArea, CardContent, Container, Stack, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import ChecklistIcon from '@mui/icons-material/Checklist'
import FitnessCenterIcon from '@mui/icons-material/FitnessCenter'
import FormatQuoteIcon from '@mui/icons-material/FormatQuote'
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment'
import PlaylistPlayIcon from '@mui/icons-material/PlaylistPlay'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import { Link } from 'react-router-dom'
import { QUOTES } from '../data/quotes'
import { todayISTString } from '../utils/istTime'

const shortcuts = [
  { title: 'Playlists', detail: 'Organize your workout routines', path: '/workout-playlist', Icon: PlaylistPlayIcon },
  { title: 'Progress', detail: 'Review your training and measurements', path: '/progress', Icon: ShowChartIcon },
  { title: 'Diet & nutrition', detail: 'Log meals, calories and macros', path: '/diet', Icon: LocalFireDepartmentIcon },
  { title: 'Workout variants', detail: 'Build and customize your workouts', path: '/variant', Icon: FitnessCenterIcon }
]

export default function Home() {
  const dayIndex = Math.floor(Date.parse(todayISTString()) / 86_400_000)
  const quote = QUOTES[(dayIndex * 17) % QUOTES.length]

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, sm: 5 } }}>
      <Stack spacing={{ xs: 3, sm: 4 }}>
        <Box
          component="section"
          sx={theme => ({
            p: { xs: 3, sm: 5 },
            borderRadius: 4,
            border: '1px solid',
            borderColor: 'divider',
            backgroundColor: 'background.paper',
            backgroundImage: 'radial-gradient(ellipse at top right, ' + alpha(theme.palette.primary.main, 0.24) + ', transparent 72%)'
          })}
        >
          <Typography component="h1" variant="h3" fontWeight={800} letterSpacing="-0.04em">
            Your fitness dashboard
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1.5, mb: 3 }}>
            Plan your training, keep up with daily routines, and track your progress.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Button component={Link} to="/today" variant="contained" startIcon={<FitnessCenterIcon />}>
              Today's workout
            </Button>
            <Button component={Link} to="/todo" variant="outlined" startIcon={<ChecklistIcon />}>
              Tasks & routines
            </Button>
          </Stack>
        </Box>

        <Box component="section" aria-labelledby="tracking-tools">
          <Typography id="tracking-tools" component="h2" variant="h6" fontWeight={700} sx={{ mb: 1.5 }}>
            Tracking tools
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 1.5 }}>
            {shortcuts.map(({ title, detail, path, Icon }) => (
              <Card key={path} variant="outlined" sx={{ borderRadius: 3 }}>
                <CardActionArea component={Link} to={path} sx={{ height: '100%' }}>
                  <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minHeight: 88 }}>
                    <Box sx={theme => ({
                      display: 'grid', placeItems: 'center', flexShrink: 0, width: 44, height: 44,
                      borderRadius: 2, color: 'primary.main',
                      bgcolor: alpha(theme.palette.primary.main, 0.12)
                    })}>
                      <Icon />
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography component="h3" fontWeight={700}>{title}</Typography>
                      <Typography variant="body2" color="text.secondary">{detail}</Typography>
                    </Box>
                    <ArrowForwardIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                  </CardContent>
                </CardActionArea>
              </Card>
            ))}
          </Box>
        </Box>

        {quote && (
          <Stack direction="row" spacing={1.5} sx={{ px: 2, py: 1, color: 'text.secondary' }}>
            <FormatQuoteIcon color="primary" />
            <Box component="blockquote" sx={{ m: 0 }}>
              <Typography>{quote.text}</Typography>
              <Typography variant="caption" component="cite">{quote.author}</Typography>
            </Box>
          </Stack>
        )}
      </Stack>
    </Container>
  )
}
