/// <reference types="vite/client" />

declare module '*.vue' {
    import type { DefineComponent } from 'vue';
    const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;
    export default component;
}

declare module 'virtual:icons-catalog' {
    import type { IconNode } from '@bestiary-ui/icons';

    export interface RawIconCatalogItem {
        name: string;
        categories: string[];
        tags: string[];
        aliases: string[];
        deprecated: boolean;
        outline: IconNode | null;
        solid: IconNode | null;
        rawOutlineSvg: string;
        rawSolidSvg: string;
    }

    export const catalog: RawIconCatalogItem[];
}

declare module '@bestiary-ui/icons-vue/Icon' {
    import type { DefineComponent } from 'vue';
    import type { BaseIconProps } from '@bestiary-ui/icons-vue';
    export const Icon: DefineComponent<BaseIconProps>;
}
