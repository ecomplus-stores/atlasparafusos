/**
 * Põe a medida como primeira escolha. A ordem das escolhas vem da ordem dos campos na
 * variação, e cada escolha só limita as que vêm depois dela.
 */
export default body => {
  if (!body || !Array.isArray(body.variations)) return body
  return {
    ...body,
    variations: body.variations.map(variation => {
      const { measure, ...others } = variation.specifications || {}
      return measure ? { ...variation, specifications: { measure, ...others } } : variation
    })
  }
}
