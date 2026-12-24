import test from 'node:test'
import assert from 'node:assert/strict'

function parseTo12h(raw) {
  const trimmed = String(raw || '').trim().toUpperCase()
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/)
  if (ampmMatch) {
    const h = Math.min(12, Math.max(1, parseInt(ampmMatch[1], 10)))
    return { hour: String(h).padStart(2, '0'), minute: ampmMatch[2], period: ampmMatch[3] }
  }
  const h24Match = trimmed.match(/^(\d{1,2}):(\d{2})$/)
  if (h24Match) {
    const h24 = parseInt(h24Match[1], 10)
    const period = h24 >= 12 ? 'PM' : 'AM'
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12
    return { hour: String(h12).padStart(2, '0'), minute: h24Match[2], period }
  }
  return { hour: '09', minute: '00', period: 'AM' }
}

function isStrongPassword(pw) {
  return typeof pw === 'string' && pw.length >= 8 && /[A-Z]/.test(pw) && /[0-9]/.test(pw)
}

test('converts 24-hour times cleanly into 12-hour AM/PM format', () => {
  assert.deepEqual(parseTo12h('00:30'), { hour: '12', minute: '30', period: 'AM' })
  assert.deepEqual(parseTo12h('09:00'), { hour: '09', minute: '00', period: 'AM' })
  assert.deepEqual(parseTo12h('12:15'), { hour: '12', minute: '15', period: 'PM' })
  assert.deepEqual(parseTo12h('18:45'), { hour: '06', minute: '45', period: 'PM' })
  assert.deepEqual(parseTo12h('07:30 PM'), { hour: '07', minute: '30', period: 'PM' })
})

test('validates SkillBarter password policy correctly', () => {
  assert.equal(isStrongPassword('Pass1234'), true)
  assert.equal(isStrongPassword('weak'), false)
  assert.equal(isStrongPassword('lowercase1'), false)
  assert.equal(isStrongPassword('NoDigitsHere'), false)
})

function mergeUniqueSkills(lists) {
  const seen = new Set()
  const merged = []
  for (const list of lists) {
    for (const raw of list) {
      const name = String(raw || '').trim()
      if (!name) continue
      const key = name.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        merged.push(name)
      }
    }
  }
  return merged
}

function resolveSkillFee(skillsOffered, selectedSkill, fallbackFee = 10, isSwap = false) {
  if (isSwap) return 0
  const match = (skillsOffered || []).find(
    (s) => s.skillName.trim().toLowerCase() === String(selectedSkill || '').trim().toLowerCase()
  )
  return match?.creditsPerSession ?? fallbackFee
}

test('merges custom skills case-insensitively without duplicates', () => {
  const merged = mergeUniqueSkills([['Python', 'SQL'], ['python', '  Docker  ', '']])
  assert.deepEqual(merged, ['Python', 'SQL', 'Docker'])
})

test('resolves per-skill mentor fee and 0-SC swap overrides cleanly', () => {
  const offers = [
    { skillName: 'Python', creditsPerSession: 5 },
    { skillName: 'SQL', creditsPerSession: 15 },
  ]
  assert.equal(resolveSkillFee(offers, 'python', 10, false), 5)
  assert.equal(resolveSkillFee(offers, 'SQL', 10, false), 15)
  assert.equal(resolveSkillFee(offers, 'React', 12, false), 12)
  assert.equal(resolveSkillFee(offers, 'SQL', 10, true), 0)
})
