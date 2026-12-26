// These suites use a disposable host and exercise a particular existing team.
export async function prepareCouncil(page) {
  const changed = await page.evaluate(async () => {
    const { bots } = await (await fetch('/api/cete/bots')).json()
    if (bots.some(bot => bot.id === 'room-council')) return false
    const response = await fetch('/api/cete/starters', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'room-council' }),
    })
    if (!response.ok) throw new Error('Could not prepare the council fixture')
    return true
  })
  if (changed) await page.reload()
}
