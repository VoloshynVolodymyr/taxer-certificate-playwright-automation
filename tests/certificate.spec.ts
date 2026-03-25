import { test, expect } from '@playwright/test'
import { CertificatePage } from '../pages/CertificatePage'

test.describe('Certificate Interface', () => {
  let certificatePage: CertificatePage

  test.beforeEach(async ({ page }) => {
    certificatePage = new CertificatePage(page)
    await certificatePage.open()
    await certificatePage.clickDownload()
  })

  test('TC-01: should display drag-and-drop zone after clicking download button', async () => {
    await expect(certificatePage.dropZone).toBeVisible()
    await expect(certificatePage.dropZone).toHaveText(/Перетягніть сертфікат/)
  })

  test('TC-02:should upload cert.cer file', async () => {
    await certificatePage.uploadCertificate('cert.cer')
    await expect(certificatePage.certificateList).toBeVisible()
  })

  test('TC-06: should verify that selected certificate name matches SubjectCN in details', async ({
    page
  }) => {
    const certificatePage = new CertificatePage(page)

    await certificatePage.uploadCertificate('cert.cer')
    await certificatePage.clickDownload()
    await certificatePage.uploadCertificate('cert2.cer')

    const nameInList = (await certificatePage.certificateItems.first().innerText()).trim()
    await certificatePage.selectCertificateByIndex(0)
    const nameInDetails = (await certificatePage.subjectCN.innerText()).trim()

    expect(nameInList, 'Ім’я у списку має збігатися з SubjectCN у деталях').toBe(nameInDetails)
  })

  test('TC-04: should upload two files and display them after page reload', async () => {
    await certificatePage.uploadCertificate('cert.cer')
    await certificatePage.clickDownload()
    await certificatePage.uploadCertificate('cert2.cer')
    await expect(certificatePage.certificateItems).toHaveCount(2)
    await certificatePage.open()
    await expect(certificatePage.certificateList).toBeVisible({ timeout: 10000 })
    await expect(certificatePage.certificateItems).toHaveCount(2)
    await expect(certificatePage.certificateItems.first()).toContainText('Тестувальник Tellipse')
    await expect(certificatePage.certificateItems.last()).toContainText('Лиференко')
  })

  test('TC-07: should not allow duplicate certificates', async ({ page }) => {
    const certificatePage = new CertificatePage(page)

    await certificatePage.uploadCertificate('cert.cer')
    await certificatePage.clickDownload()
    await certificatePage.uploadCertificate('cert.cer')

    const count = await certificatePage.certificateItems.count()
    const actualCount = await certificatePage.certificateItems.count()
    const errorMessage = `BUG: Виявлено дублювання. Очікувався 1 запис, але знайдено ${actualCount}`

    await expect.soft(certificatePage.certificateItems, errorMessage).toHaveCount(1)

    if (count > 1) {
      const resultRow = page.locator('.row')

      await resultRow.screenshot({
        path: `./test-results/bug-duplicate-row-${Date.now()}.png`
      })
    }
  })

  test('TC-05: should verify certificates are saved in localStorage', async ({ page }) => {
    const certificatePage = new CertificatePage(page)
    await certificatePage.uploadCertificate('cert.cer')
    await certificatePage.clickDownload()
    await certificatePage.uploadCertificate('cert2.cer')

    const certs = await certificatePage.getCertsFromLocalStorage()
    expect(certs).not.toBeNull()
    const keys = Object.keys(certs)
    expect(keys.length).toBe(2)
  })
})

test.describe('Data Driven Certificate Validation', () => {
  const certificates = [
    'cert.cer',
    'cert2.cer',
    'ekpp_sign_2014.cer',
    'idd_2019.cer',
    'privat_2018.cer',
    'Нестеренко_Володимир_Борисович_(Тест)-8101916.cer',
    'Таксер Тест Тестович.cer',
    'Тестовий_Платник_4_(Тест)-8101916.cer',
    'Тестувальник Tellipse 1111.cer',
    'Сухаренко_Олег_Андрійович_(Тест)-8101900.cer'
  ]

  for (const certFile of certificates) {
    test(`TC-03: Validation for: ${certFile}`, async ({ page }) => {
      const certificatePage = new CertificatePage(page)

      await certificatePage.open()
      await certificatePage.clickDownload()
      await certificatePage.uploadCertificate(certFile)

      try {
        await expect(certificatePage.subjectCN).toHaveText(/^[а-яА-ЯёЁa-zA-Z\s]+$/)
        await expect(certificatePage.certificateItems.last()).toHaveText(/^[а-яА-ЯёЁa-zA-Z\s]+$/)

        const fromText = await certificatePage.validFrom.innerText()
        const tillText = await certificatePage.validTill.innerText()

        const dateFrom = new Date(fromText.replace(' UTC', ''))
        const dateTill = new Date(tillText.replace(' UTC', ''))

        expect
          .soft(
            dateTill.getTime(),
            `ValidTill (${tillText}) should be greater than ValidFrom (${fromText})`
          )
          .toBeGreaterThan(dateFrom.getTime())
      } catch (error) {
        const fileName = certFile.replace(/[/\\?%*:|"<>]/g, '-')
        await certificatePage.mainRow.screenshot({ path: `./test-results/failed-${fileName}.png` })
        throw error
      } finally {
        await certificatePage.clearLocalStorage()
      }
    })
  }
})
