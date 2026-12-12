import { lazy, Suspense } from 'react'
import { LinearProgress } from '@mui/material'
import { Routes, Route, Navigate } from 'react-router-dom'

import Layout from './components/Layout'

const VariantPage = lazy(() => import('./pages/Variant'))
const WorkoutPlaylist = lazy(() => import('./pages/WorkoutPlaylist'))
const ProgressPage = lazy(() => import('./pages/ProgressPage'))
const TodayWorkout = lazy(() => import('./pages/TodayWorkout'))
const ExerciseDatabasePage = lazy(() => import('./pages/ExerciseDatabasePage'))
const TodoApp = lazy(() => import('./pages/TodoApp'))
const NutritionTracker = lazy(() => import('./pages/NutritionTracker'))

export default function App() {

  return (
    <Layout>
      <Suspense fallback={<LinearProgress aria-label="Loading page" />}>
        <Routes>
          <Route path="/" element={<Navigate replace to="/todo" />} />
          <Route path="/todo" element={<TodoApp />} />
          <Route path="/home" element={<Navigate replace to="/todo" />} />
          <Route path="/variant" element={<VariantPage />} />
          <Route path="/today" element={<TodayWorkout />} />
          <Route path="/workout-playlist" element={<WorkoutPlaylist />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/diet" element={<NutritionTracker />} />
          <Route path="/exercise-database" element={<ExerciseDatabasePage />} />
          <Route path="*" element={<Navigate replace to="/todo" />} />
        </Routes>
      </Suspense>
    </Layout>
  )
}