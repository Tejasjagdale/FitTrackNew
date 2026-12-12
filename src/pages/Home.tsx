import { Box, Button, CardActionArea, Stack, Typography } from '@mui/material'
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded'
import FitnessCenterRounded from '@mui/icons-material/FitnessCenterRounded'
import RestaurantRounded from '@mui/icons-material/RestaurantRounded'
import ShowChartRounded from '@mui/icons-material/ShowChartRounded'
import PlaylistPlayRounded from '@mui/icons-material/PlaylistPlayRounded'
import { Link } from 'react-router-dom'

const shortcuts = [
  { title: 'Body progress', detail: 'Log weight and measurements and review your trends.', to: '/progress', Icon: ShowChartRounded },
  { title: 'Meal log', detail: 'Log what you ate and estimate calories and macros.', to: '/diet', Icon: RestaurantRounded },
  { title: 'Workout playlists', detail: 'Organize your sessions or start a saved workout.', to: '/workout-playlist', Icon: PlaylistPlayRounded }
]

export default function Home() {
  return (
    <Stack spacing={{ xs: 3, md: 4 }}>
      <Box component="section" className="fit-health-hero" aria-labelledby="training-heading">
        <Box className="fit-hero-content">
          <Typography id="training-heading" component="h1" className="fit-hero-title">Today's workout</Typography>
          <Button component={Link} to="/today" variant="contained" sx={{ mt: 1.5 }} startIcon={<FitnessCenterRounded />}>Open workout</Button>
        </Box>
      </Box>

      <Box className="fit-health-tools">
        {shortcuts.map(({ title, detail, to, Icon }) => (
          <CardActionArea component={Link} to={to} className="fit-tool" key={to}>
            <Box className="fit-tool-icon"><Icon /></Box>
            <Box sx={{ my: { xs: 0, sm: 1 } }}>
              <Typography component="h2" variant="h6" fontWeight={750}>{title}</Typography>
              <Typography variant="body2" color="text.secondary">{detail}</Typography>
            </Box>
            <ArrowForwardRounded fontSize="small" color="action" />
          </CardActionArea>
        ))}
      </Box>
    </Stack>
  )
}
