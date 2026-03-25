import { Page, Locator } from '@playwright/test'

export class BasePage {
  readonly page: Page
  readonly runProjectButton: Locator

  constructor(page: Page) {
    this.page = page
    this.runProjectButton = page.getByRole('button', { name: 'Run this project' })
  }

  async navigate(path: string = '') {
    await this.page.goto(`https://js-qvfsmdwp.stackblitz.io${path}`)

    await this.runProjectButton.click({ timeout: 5000 }).catch(() => {})
  }

  async isRunButtonVisible(): Promise<boolean> {
    try {
      await this.runProjectButton.waitFor({ state: 'visible', timeout: 5000 })
      return true
    } catch {
      return false
    }
  }
}
