<script lang="tsx">
  import { PropType } from 'vue'
  import { ElMenu, ElScrollbar } from 'element-plus'
  import { useAppStore } from '@/store/modules/app'
  import { usePermissionStore } from '@/store/modules/permission'
  import { useRenderMenuItem } from './components/useRenderMenuItem'
  import { isUrl } from '@/utils/is'
  import { useDesign } from '@/hooks/web/useDesign'
  import { LayoutType } from '@/types/layout'
  
  const { getPrefixCls } = useDesign()
  
  const prefixCls = getPrefixCls('menu')
  
  export default defineComponent({
    // eslint-disable-next-line vue/no-reserved-component-names
    name: 'Menu',
    props: {
      menuSelect: {
        type: Function as PropType<(index: string) => void>,
        default: undefined
      }
    },
    setup(props) {
      const appStore = useAppStore()
  
      const layout = computed(() => appStore.getLayout)
  
      const { push, currentRoute } = useRouter()
  
      const permissionStore = usePermissionStore()
  
      const menuMode = computed((): 'vertical' | 'horizontal' => {
        // 竖
        const vertical: LayoutType[] = ['classic', 'topLeft', 'cutMenu']
  
        if (vertical.includes(unref(layout))) {
          return 'vertical'
        } else {
          return 'horizontal'
        }
      })
  
      const routers = computed(() =>
        unref(layout) === 'cutMenu' ? permissionStore.getMenuTabRouters : permissionStore.getRouters
      )
  
      const collapse = computed(() => appStore.getCollapse)
  
      const uniqueOpened = computed(() => appStore.getUniqueOpened)
  
      const activeMenu = computed(() => {
        const { meta, path } = unref(currentRoute)
        // if set path, the sidebar will highlight the path you set
        if (meta.activeMenu) {
          return meta.activeMenu as string
        }
        return path
      })
  
      const menuSelect = (index: string) => {
        if (props.menuSelect) {
          props.menuSelect(index)
        }
        // 自定义事件
        if (isUrl(index)) {
          window.open(index)
        } else {
          push(index)
        }
      }
  
      const renderMenuWrap = () => {
        if (unref(layout) === 'top') {
          return renderMenu()
        } else {
          return <ElScrollbar>{renderMenu()}</ElScrollbar>
        }
      }
  
      const renderMenu = () => {
        return (
          <ElMenu
            defaultActive={unref(activeMenu)}
            mode={unref(menuMode)}
            collapse={
              unref(layout) === 'top' || unref(layout) === 'cutMenu' ? false : unref(collapse)
            }
            uniqueOpened={unref(layout) === 'top' ? false : unref(uniqueOpened)}
            backgroundColor="var(--left-menu-bg-color)"
            textColor="var(--left-menu-text-color)"
            activeTextColor="var(--left-menu-text-active-color)"
            popperClass={
              unref(menuMode) === 'vertical'
                ? `${prefixCls}-popper--vertical`
                : `${prefixCls}-popper--horizontal`
            }
            onSelect={menuSelect}
          >
            {{
              default: () => {
                const { renderMenuItem } = useRenderMenuItem()
                return renderMenuItem(unref(routers))
              }
            }}
          </ElMenu>
        )
      }
  
      return () => (
        <div
          id={prefixCls}
          class={[
            `${prefixCls} ${prefixCls}__${unref(menuMode)}`,
            'h-[100%] overflow-hidden flex-col bg-[var(--left-menu-bg-color)]',
            {
              'w-[var(--left-menu-min-width)]': unref(collapse) && unref(layout) !== 'cutMenu',
              'w-[var(--left-menu-max-width)]': !unref(collapse) && unref(layout) !== 'cutMenu'
            }
          ]}
        >
          {renderMenuWrap()}
        </div>
      )
    }
  })
  </script>
  
  <style lang="scss" scoped>
  $prefix-cls: #{$namespace}-menu;
  
  .#{$prefix-cls} {
    position: relative;
    transition: width var(--transition-time-02);
  
    :deep(.#{$elNamespace}-menu) {
      width: 100% !important;
      border-right: none;
      // 为菜单项添加过渡动画
      .#{$elNamespace}-menu-item {
        // transition: background-color 0.3s ease, color 0.3s ease !important;
        transition: none !important;
        background-color: transparent !important;
        position: relative;
        overflow: visible;
        
        // 为文字内容添加过渡动画，非激活状态默认右移
        .#{$prefix-cls}__title {
          transition: transform 0.3s ease, color 0.3s ease !important;
          display: inline-block;
          transform: translateX(8px); // 默认右移，激活时会过渡到0
        }
      }
  
      // 设置选中时子标题的颜色（父路由高亮使用主题主色）
      // 当子菜单活跃时，父级菜单的样式增强，以区分层级
      .#{$elNamespace}-sub-menu.is-active {
        & > .#{$elNamespace}-sub-menu__title {
          color: var(--el-color-primary) !important;
          // 添加浅色背景，与子菜单活跃时的深色背景形成对比
          background-color: rgba(var(--el-color-primary-rgb), 0.1) !important;
          // 添加左侧边框指示，表示这是父级菜单
          border-left: 3px solid var(--el-color-primary) !important;
          border-radius: var(--border-radius-base);
          padding-left: 9px !important; // 减去边框宽度，保持对齐
          margin: 0 7px 0 6px;
          font-weight: 500;
          position: relative;
          
          // 确保图标也使用主题色
          .#{$elNamespace}-icon,
          svg,
          i {
            color: var(--el-color-primary) !important;
          }
          
          svg {
            fill: var(--el-color-primary) !important;
          }
          
          // 悬停时保持样式
          &:hover {
            background-color: rgba(var(--el-color-primary-rgb), 0.15) !important;
            color: var(--el-color-primary) !important;
            border-left-color: var(--el-color-primary) !important;
            
            .#{$elNamespace}-icon,
            svg,
            i {
              color: var(--el-color-primary) !important;
            }
            
            svg {
              fill: var(--el-color-primary) !important;
            }
          }
        }
      }
  
      // 设置子菜单悬停的高亮和背景色（使用主题主色）
      .#{$elNamespace}-sub-menu__title,
      .#{$elNamespace}-menu-item {
        &:hover {
          // 悬停字体颜色使用当前主题色
          color: var(--el-color-primary) !important;
          // 悬停背景保持菜单背景色，避免过于花哨
          background-color: var(--left-menu-bg-color) !important;
        }
      }
  
      // 设置选中时的高亮背景和高亮颜色
      .#{$elNamespace}-menu-item.is-active {
        color: #fff !important;
        // 选中背景使用主题里配置的菜单激活背景色（默认跟随主色）
        background-color: var(--left-menu-bg-active-color) !important;
        // background-color: #000 !important;
        // border-radius: 10px 0 0 10px;
        // border-top-left-radius: 30px !important;
        // border-bottom-left-radius: 30px !important;
        // padding-left: 12px;
        // border-radius: 16px;
        border-radius: var(--border-radius-base);
        padding: 12px 12px;
        margin: 0 7px 0 6px;
        box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.3);
        // margin-left: 6px;


        // 文字位置正常（从左边移入的效果通过transition实现）
        .#{$prefix-cls}__title {
          transform: translateX(0);
        }

        // 确保图标、文字和所有子元素都是白色
        .#{$elNamespace}-icon,
        svg,
        i,
        span,
        .#{$prefix-cls}__title {
          color: #fff !important;
        }

        // 确保SVG图标填充色也是白色
        svg {
          fill: #fff !important;
        }

        &:hover {
          // 选中项悬停时保持与选中状态一致
          background-color: var(--left-menu-bg-active-color) !important;
          color: #fff !important;
          // border-radius: 10px 0 0 10px;
          // border-top-left-radius: 30px !important;
          // border-bottom-left-radius: 30px !important;
          // padding-left: 12px;
          // margin-left: 6px;
          border-radius: var(--border-radius-base);
        padding: 12px 12px;
        margin: 0 7px 0 6px;
          
          .#{$elNamespace}-icon,
          svg,
          i,
          span,
          .#{$prefix-cls}__title {
            color: #fff !important;
          }

          svg {
            fill: #fff !important;
          }
        }
      }
  
      .#{$elNamespace}-menu-item.is-active {
        position: relative;
      }


      // 设置子菜单的背景颜色
      .#{$elNamespace}-menu {
        .#{$elNamespace}-sub-menu__title,
        .#{$elNamespace}-menu-item:not(.is-active) {
          background-color: var(--left-menu-bg-light-color) !important;
        }
      }
    }
  
    // 折叠时的最小宽度
    :deep(.#{$elNamespace}-menu--collapse) {
      width: var(--left-menu-min-width);
  
      & > .is-active,
      & > .is-active > .#{$elNamespace}-sub-menu__title {
        position: relative;
        background-color: var(--left-menu-collapse-bg-active-color) !important;
        // 折叠状态下父级菜单文字也使用主题主色
        color: var(--el-color-primary) !important;
      }

      // // 收起状态下菜单项和子菜单标题居中
      // .#{$elNamespace}-menu-item,
      // .#{$elNamespace}-sub-menu__title {
      //   display: flex;
      //   justify-content: center;
      //   align-items: center;
      //   padding-left: 0 !important;
      //   padding-right: 0 !important;
      // }

      // // 收起状态下的图标样式：黑色背景，圆角
      // .#{$elNamespace}-menu-item,
      // .#{$elNamespace}-sub-menu__title {
      //   .#{$elNamespace}-icon,
      //   .v-icon,
      //   [class*='icon'] {
      //     display: inline-flex;
      //     align-items: center;
      //     justify-content: center;
      //     width: 32px;
      //     height: 32px;
      //     background-color: #000;
      //     border-radius: 8px;
      //     color: #fff !important;
      //     flex-shrink: 0;
      //     margin: 0 auto;
          
      //     svg {
      //       color: #fff !important;
      //       fill: #fff !important;
      //     }
          
      //     span {
      //       color: #fff !important;
            
      //       svg {
      //         color: #fff !important;
      //         fill: #fff !important;
      //       }
      //     }
      //   }
      // }

      // // 收起状态下激活项的图标样式
      // .#{$elNamespace}-menu-item.is-active,
      // .#{$elNamespace}-sub-menu.is-active .#{$elNamespace}-sub-menu__title {
      //   .#{$elNamespace}-icon,
      //   .v-icon,
      //   [class*='icon'] {
      //     background-color: #000;
      //     color: #fff !important;
          
      //     svg {
      //       color: #fff !important;
      //       fill: #fff !important;
      //     }
          
      //     span {
      //       color: #fff !important;
            
      //       svg {
      //         color: #fff !important;
      //         fill: #fff !important;
      //       }
      //     }
      //   }
      // }
    }
  
    // 折叠动画的时候，就需要把文字给隐藏掉
    :deep(.horizontal-collapse-transition) {
      // transition: 0s width ease-in-out, 0s padding-left ease-in-out, 0s padding-right ease-in-out !important;
      .#{$prefix-cls}__title {
        display: none;
      }
    }
  
    // 垂直菜单
    &__vertical {
      :deep(.#{$elNamespace}-menu--vertical) {
        &:not(.#{$elNamespace}-menu--collapse) .#{$elNamespace}-sub-menu__title,
        .#{$elNamespace}-menu-item {
          padding-right: 0;
        }
      }
    }
  
    // 水平菜单
    &__horizontal {
      height: calc(var(--top-tool-height)) !important;
  
      :deep(.#{$elNamespace}-menu--horizontal) {
        height: calc(var(--top-tool-height));
        border-bottom: none;
        // 重新设置底部高亮颜色（当子菜单活跃时，父级菜单的样式增强）
        & > .#{$elNamespace}-sub-menu.is-active {
          .#{$elNamespace}-sub-menu__title {
            color: var(--el-color-primary) !important;
            border-bottom-color: var(--el-color-primary) !important;
            border-bottom-width: 3px !important;
            // 添加浅色背景，与子菜单活跃时的深色背景形成对比
            background-color: rgba(var(--el-color-primary-rgb), 0.1) !important;
            font-weight: 500;
            
            // 确保图标也使用主题色
            .#{$elNamespace}-icon,
            svg,
            i {
              color: var(--el-color-primary) !important;
            }
            
            svg {
              fill: var(--el-color-primary) !important;
            }
            
            // 悬停时保持样式
            &:hover {
              background-color: rgba(var(--el-color-primary-rgb), 0.15) !important;
              color: var(--el-color-primary) !important;
              border-bottom-color: var(--el-color-primary) !important;
              
              .#{$elNamespace}-icon,
              svg,
              i {
                color: var(--el-color-primary) !important;
              }
              
              svg {
                fill: var(--el-color-primary) !important;
              }
            }
          }
        }
  
        .#{$elNamespace}-menu-item.is-active {
          position: relative;
  
          &::after {
            display: none !important;
          }
        }
  
        .#{$prefix-cls}__title {
          /* stylelint-disable-next-line */
          max-height: calc(var(--top-tool-height) - 2px) !important;
          /* stylelint-disable-next-line */
          line-height: calc(var(--top-tool-height) - 2px);
        }
      }
    }
  }
  </style>
  
  <style lang="scss">
  $prefix-cls: #{$namespace}-menu-popper;
  
  .#{$prefix-cls}--vertical,
  .#{$prefix-cls}--horizontal {
    // 设置选中时子标题的颜色（当子菜单活跃时，父级菜单的样式增强）
    .el-sub-menu.is-active {
      & > .el-sub-menu__title {
        color: var(--el-color-primary) !important;
        // 添加浅色背景，与子菜单活跃时的深色背景形成对比
        background-color: rgba(var(--el-color-primary-rgb), 0.1) !important;
        // 添加左侧边框指示，表示这是父级菜单
        border-left: 3px solid var(--el-color-primary) !important;
        border-radius: var(--border-radius-base);
        padding-left: 9px !important; // 减去边框宽度，保持对齐
        margin-left: 6px;
        font-weight: 500;
        position: relative;
        
        // 确保图标也使用主题色
        .el-icon,
        svg,
        i {
          color: var(--el-color-primary) !important;
        }
        
        svg {
          fill: var(--el-color-primary) !important;
        }
        
        // 悬停时保持样式
        &:hover {
          background-color: rgba(var(--el-color-primary-rgb), 0.15) !important;
          color: var(--el-color-primary) !important;
          border-left-color: var(--el-color-primary) !important;
          
          .el-icon,
          svg,
          i {
            color: var(--el-color-primary) !important;
          }
          
          svg {
            fill: var(--el-color-primary) !important;
          }
        }
      }
    }
  
    // 设置子菜单悬停的高亮和背景色（使用主题主色）
    .el-sub-menu__title,
    .el-menu-item {
      &:hover {
        // 悬停字体颜色使用当前主题色
        color: var(--el-color-primary) !important;
        background-color: var(--left-menu-bg-color) !important;
      }
    }
  
    // 设置选中时的高亮背景（使用主题菜单激活背景色）
    .el-menu-item.is-active {
      position: relative;
      background-color: var(--left-menu-bg-active-color) !important;
      color: #fff !important;
      border-radius: 10px 0 0 10px;
      padding-left: 12px;
      margin-left: 6px;
  
      // 确保图标、文字和所有子元素都是白色
      .el-icon,
      svg,
      i,
      span {
        color: #fff !important;
      }
  
      // 确保SVG图标填充色也是白色
      svg {
        fill: #fff !important;
      }
  
      &:hover {
        // 选中项悬停时保持与选中状态一致
        background-color: var(--left-menu-bg-active-color) !important;
        color: #fff !important;
        border-radius: 10px 0 0 10px;
        padding-left: 12px;
        margin-left: 6px;
        
        .el-icon,
        svg,
        i,
        span {
          color: #fff !important;
        }
  
        svg {
          fill: #fff !important;
        }
      }
    }
  }
  </style>
  