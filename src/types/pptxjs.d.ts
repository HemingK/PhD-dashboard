declare module 'pptxjs' {
  export default class PptxJs {
    constructor(arrayBuffer: ArrayBuffer, container: HTMLElement)
    load(): Promise<void>
    render(): void
    getSlides(): unknown[]
  }
}
