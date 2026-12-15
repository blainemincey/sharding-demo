export const colors = {
  slate: '#001E2B',
  evergreen: '#023430',
  springGreen: '#00ED64',
  chartreuse: '#B1FF05',
  offWhite: '#FAFBFC',
  deepOrange: '#FF4F00',
  chromeYellow: '#FFAD00',
  sky: '#00C2EB',
  purple: '#765CF8',
  pink: '#D959EA',
} as const

export const fonts = {
  headline: "'Special Gothic Condensed One', sans-serif",
  body: "'Special Gothic', sans-serif",
  mono: "'Source Code Pro', monospace",
} as const

export const shardColors = [
  colors.sky,
  colors.purple,
  colors.pink,
  colors.chartreuse,
  colors.chromeYellow,
  colors.springGreen,
  colors.deepOrange,
  colors.slate,
] as const
