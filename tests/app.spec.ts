import { test, expect } from '@playwright/test'

test('overview and theme controls', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('Scientific Overview')).toBeVisible()
  await expect(page.getByText(/API online/i)).toBeVisible()
  await page.getByRole('button', { name: /Theme/ }).click()
  await expect(page.locator('.app')).toHaveClass(/light/)
})

test('quantum hall controls and graph pages', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Quantum Hall Effect' }).click()
  await expect(page.getByRole('heading', { name: 'Quantum Hall Effect' })).toBeVisible()
  await page.getByRole('button', { name: 'Calculate' }).click()
  await expect(page.getByText('Hall resistance', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Landau Levels' }).click()
  await expect(page.getByRole('heading', { name: 'Landau Levels' })).toBeVisible()
  await page.getByRole('button', { name: 'Calculate levels' }).click()
})

test('Corbino inputs and export', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Corbino Thermal Transport' }).click()
  await expect(page.getByRole('heading', { name: 'Corbino Thermal Transport' })).toBeVisible()
  await page.getByRole('button', { name: 'Calculate profile' }).click()
  await expect(page.getByText('Thermal conductance')).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download profile CSV' }).click()
  expect((await downloadPromise).suggestedFilename()).toBe('corbino_profile.csv')
})

test('composite-fermion model and synthetic export', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'CF Model Validation' }).click()
  await expect(page.getByText('Composite-Fermion Model Validation')).toBeVisible()
  await page.getByRole('button', { name: 'Calculate synthetic model' }).click()
  await expect(page.getByText('SYNTHETIC DATA')).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download synthetic CSV' }).click()
  expect((await downloadPromise).suggestedFilename()).toBe('synthetic_composite_fermion_ct.csv')
})

test('experimental upload, linear fit, and relaxation export', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Experimental Data Analysis' }).click()
  await page.locator('input[type=file]').setInputFiles({
    name: 'test.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('time_s,temperature_K\n0,0.080\n1,0.071\n2,0.059\n5,0.044\n10,0.038\n'),
  })
  await expect(page.getByText(/Preview: 5 rows/)).toBeVisible()
  await page.getByLabel('x values').fill('0,1,2,3')
  await page.getByLabel('y values').fill('2,5,8,11')
  await page.getByRole('button', { name: 'Run fit' }).click()
  await expect(page.getByText(/Slope/)).toBeVisible()
  await page.getByLabel('Time (s)').fill('0,1,2,5,10')
  await page.getByLabel('Temperature (K)').fill('0.080,0.071,0.059,0.044,0.038')
  await page.getByRole('button', { name: 'Fit single-exponential relaxation' }).click()
  await expect(page.getByText(/τ =/)).toBeVisible()
})

test('signal benchmark and spectrum export', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Signal Processing' }).click()
  await page.getByRole('button', { name: 'Run benchmark' }).click()
  await expect(page.getByText(/filter-dependent, not SNR/)).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download spectrum CSV' }).click()
  expect((await downloadPromise).suggestedFilename()).toBe('synthetic_spectrum.csv')
})

test('virtual instrument controls', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Virtual Instruments' }).click()
  await page.getByRole('button', { name: 'Start magnetic-field sweep' }).click()
  await expect(page.getByText(/Simulated 0–5 T sweep started/)).toBeVisible()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByText(/No physical equipment/)).toBeVisible()
})

test('validation and references pages', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Scientific Validation' }).click()
  await expect(page.getByRole('heading', { name: 'Scientific Validation' })).toBeVisible()
  await expect(page.getByText('Published-data reconstruction')).toBeVisible()
  await page.getByRole('button', { name: 'Research References' }).click()
  await expect(page.getByRole('heading', { name: 'Research References' })).toBeVisible()
  await expect(page.getByText(/Nature Communications/)).toBeVisible()
})
