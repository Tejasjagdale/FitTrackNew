import { Box, Button, Paper, Stack, Typography } from '@mui/material'

const macros = [
  { key: 'protein', label: 'Protein', color: '#87e5d6', caloriesPerGram: 4 },
  { key: 'carbs', label: 'Carbs', color: '#aab6fa', caloriesPerGram: 4 },
  { key: 'fats', label: 'Fat', color: '#ffc38f', caloriesPerGram: 9 }
] as const

type MealTotals = Partial<Record<(typeof macros)[number]['key'] | 'calories', number>>

export default function MacroBreakdown({ totals, date, onOpenMeals }: { totals?: MealTotals; date?: string; onOpenMeals: () => void }) {
  const entries = macros.map(macro => {
    const grams = totals?.[macro.key]
    return { ...macro, grams: grams != null && Number.isFinite(grams) && grams >= 0 ? grams : undefined }
  })
  const energy = entries.reduce((sum, entry) => sum + (entry.grams ?? 0) * entry.caloriesPerGram, 0)
  let cursor = 0
  const segments = entries.map(({ color, grams, caloriesPerGram }) => {
    const start = cursor
    cursor += energy ? (grams ?? 0) * caloriesPerGram / energy * 100 : 0
    return color + ' ' + start + '% ' + cursor + '%'
  }).join(', ')
  const calories = totals?.calories

  return (
    <Paper component="section" sx={{ p: { xs: 1.75, sm: 2.5 }, borderRadius: '20px', bgcolor: '#142239' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
        <Box>
          <Typography component="h2" variant="h6" fontWeight={750}>Nutrition</Typography>
          <Typography variant="caption" color="text.secondary">{date ?? 'No meals logged'}</Typography>
        </Box>
        <Button onClick={onOpenMeals}>{totals ? 'Meal log' : 'Log meals'}</Button>
      </Stack>
      {totals && <Stack direction="row" alignItems="center" gap={{ xs: 1.5, sm: 3 }} sx={{ mt: 1.5 }}>
        <Box aria-hidden="true" sx={{
          width: { xs: 102, sm: 126 }, aspectRatio: 1, flexShrink: 0, borderRadius: '50%',
          display: 'grid', placeItems: 'center',
          background: energy ? 'conic-gradient(' + segments + ')' : '#293a52'
        }}>
          <Box sx={{ width: '78%', aspectRatio: 1, display: 'grid', placeContent: 'center', textAlign: 'center', bgcolor: '#142239', borderRadius: '50%' }}>
            <Typography fontWeight={800}>{Number.isFinite(calories) ? Math.round(calories!).toLocaleString('en-IN') : '—'}</Typography>
            <Typography variant="caption" color="text.secondary">kcal</Typography>
          </Box>
        </Box>
        <Stack spacing={.6} sx={{ minWidth: 0, flex: 1 }}>
          {entries.map(({ key, label, color, grams }) => <Stack key={key} direction="row" justifyContent="space-between" gap={.5} alignItems="center">
            <Stack direction="row" gap={.7} alignItems="center">
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
              <Typography variant="body2">{label}</Typography>
            </Stack>
            <Typography variant="body2" fontWeight={700}>{grams == null ? '—' : grams + ' g'}</Typography>
          </Stack>)}
          <Typography variant="caption" color="text.secondary">Chart shows calorie share by macro.</Typography>
        </Stack>
      </Stack>}
    </Paper>
  )
}
