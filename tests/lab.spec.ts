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
  await expect(page.getByText('6 / 6 sobreviven')).toBeVisible()
  await page.getByLabel('ESCENARIO').selectOption('Sin productores')
  await expect(page.getByText('1 / 6 sobreviven')).toBeVisible()
  await page.getByRole('button', { name: 'Cómo funciona' }).click()
  await page.getByRole('button', { name: 'Etiquetar inestable' }).click()
  await expect(page.getByRole('status')).toHaveText(
    'Etiqueta guardada en este navegador.',
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  )
})
