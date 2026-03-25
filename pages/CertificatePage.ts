import { Locator, Page, expect } from '@playwright/test'
import { BasePage } from './BasePage'
import fs from 'fs'
import path from 'path'

export class CertificatePage extends BasePage {
  readonly downloadButton: Locator
  readonly dropZone: Locator
  readonly certificateList: Locator
  readonly certificateItems: Locator
  readonly certificateDetails: Locator
  readonly mainRow: Locator
  readonly subjectCN: Locator
  readonly validFrom: Locator
  readonly validTill: Locator

  constructor(page: Page) {
    super(page)
    this.downloadButton = page.getByRole('button', { name: 'Завантажити' })
    this.dropZone = page.locator('dropbox')
    this.certificateList = page.locator('.list-group')
    this.certificateDetails = page.locator('.certificate-details')
    this.certificateItems = this.certificateList.locator('a.list-group-item')
    this.mainRow = page.locator('.row').filter({ has: page.locator('dropbox') })
    this.subjectCN = page.locator('th:has-text("SubjectCN:") + td')
    this.validTill = page.locator('th:has-text("ValidTill:") + td')
    this.validFrom = page.locator('th:has-text("ValidFrom:") + td')
  }

  async open() {
    await this.navigate()
  }

  async clickDownload() {
    await expect(this.downloadButton).toBeVisible({ timeout: 15000 })
    await this.downloadButton.click()
  }

  async uploadCertificate(fileName: string) {
    const filePath = path.join(__dirname, '..', 'test-data', 'certificates', fileName)
    const fileBuffer = fs.readFileSync(filePath)

    const box = await this.dropZone.boundingBox()
    if (!box) throw new Error('Dropzone is not visible')

    await this.page.evaluate(
      ({ buffer, x, y, name }) => {
        const dt = new DataTransfer()
        dt.items.add(new File([new Uint8Array(buffer)], name))

        const element = document.querySelector('dropbox')
        if (element) {
          element.dispatchEvent(
            new DragEvent('dragover', { dataTransfer: dt, clientX: x, clientY: y, bubbles: true })
          )
          element.dispatchEvent(
            new DragEvent('drop', { dataTransfer: dt, clientX: x, clientY: y, bubbles: true })
          )
        }
      },
      {
        buffer: Array.from(fileBuffer),
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        name: fileName
      }
    )
  }

  async getCertsFromLocalStorage(): Promise<any> {
    const certsString = await this.page.evaluate(() => window.localStorage.getItem('certs'))
    return certsString ? JSON.parse(certsString) : null
  }

  async selectCertificateByIndex(index: number) {
    await this.certificateItems.nth(index).click()
  }

  async clearLocalStorage() {
    await this.page.evaluate(() => window.localStorage.clear())
  }
}
