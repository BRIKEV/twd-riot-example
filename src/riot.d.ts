// .riot files are compiled by rollup-plugin-riot and export a Riot component.
declare module '*.riot' {
  import type { RiotComponentWrapper } from 'riot'

  const component: RiotComponentWrapper
  export default component
}
