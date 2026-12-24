import { expect, test } from '@playwright/test'

test('rescata al conejo en el valle y amplía el minimapa', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByLabel('Escenario de juego').selectOption('Rescate del conejo')
  await page.getByLabel('Añadir Zanahoria').click()
  await page.getByLabel('Colocar en parcela 10', { exact: true }).click()
  await page.getByLabel('Día', { exact: true }).press('End')
  await expect(page.getByText('¡Valle en equilibrio!')).toBeVisible()
  await page.getByLabel('Ampliar gráfica').click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('edita el grafo y avanza la simulación', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await page.getByRole('button', { name: 'Laboratorio' }).click()
  await page.getByLabel('Reiniciar tiempo').click()
  await expect(page.getByRole('heading', { name: 'Red trófica' })).toBeVisible()
  await page.getByRole('button', { name: 'Agregar especie' }).click()
  await page.getByLabel('Nombre').fill('Ocelote')
  await page.getByLabel('Grupo').selectOption('Carnívoro')
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(
    page.getByRole('button', { name: 'Seleccionar Ocelote' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Agregar relación' }).click()
  await page.getByLabel('Consumidor').selectOption({ label: 'Ocelote' })
  await page.getByLabel('Alimento de Ocelote').selectOption({ label: 'Conejo' })
  await page.getByRole('button', { name: 'Guardar' }).click()
  await expect(page.getByText('Ocelote → Conejo')).toBeVisible()
  await page.getByRole('button', { name: 'Avanzar un paso' }).click()
  await expect(page.getByText('PASO 01 / 40')).toBeVisible()
  await page.getByRole('button', { name: 'Eliminar Ocelote' }).click()
  await expect(page.getByText('Ocelote → Conejo')).toHaveCount(0)
  await expect(page.getByText('PASO 00 / 40')).toBeVisible()
  expect(errors).toEqual([])
})

test('compara escenarios y guarda observaciones en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Laboratorio' }).click()
  await page.getByLabel('Reiniciar tiempo').click()
  await expect(page.getByText('6 / 6 sobreviven')).toBeVisible()
  await page
    .getByRole('dialog', { name: 'Laboratorio del valle' })
    .getByRole('combobox')
    .selectOption('Sin productores')
  await expect(page.getByText('0 / 6 sobreviven')).toBeVisible()
  await page.getByRole('button', { name: 'Cómo funciona' }).click()
  await page.getByRole('button', { name: 'Etiquetar inestable' }).click()
  await expect(page.getByRole('status')).toHaveText(
    'Etiqueta guardada en este navegador.',
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  )
})
import { simulate } from '../src/life'
import { presets } from '../src/eco'

test('movimiento, energía, capturas y nacimientos son reproducibles', () => {
  const world = presets['Bosque andino']
  const run = simulate(world)
  expect(simulate(world, 42, false).final).toEqual(run.final)
  expect(simulate(world, 43, false).final).not.toEqual(run.final)
  const last = run.history.at(-1)!
  expect(last.births).toBeGreaterThan(0)
  expect(last.hunts).toBeGreaterThan(0)
  const actions = new Set(
    run.history.flatMap((s) => s.animals.map((a) => a.action)),
  )
  for (const action of ['Huye', 'Persigue', 'Come', 'Busca alimento'])
    expect(actions.has(action)).toBe(true)
  for (const snap of run.history) {
    for (const species of world.species.filter((s) => s.role !== 'Productor')) {
      expect(
        snap.animals.filter((a) => a.kind === world.species.indexOf(species))
          .length,
      ).toBe(snap.frame[species.id])
    }
  }
})
test('el panel compara 30 partidas', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Modelo GNN/ }).click()
  await page.getByRole('button', { name: 'Simular 30 partidas' }).click()
  await expect(page.getByText(/de 30 partidas sobrevivieron/)).toBeVisible()
})
