'use client'

import * as React from 'react'
import {
  ChevronRight,
  Folder,
  FolderOpen,
  FolderPlus,
  Trash2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FolderNode } from './vault-shared'

// Collapsible folder tree. Folders are owner-scoped; the All documents entry
// is a virtual root that clears the folder filter.

interface TreeNode extends FolderNode {
  children: TreeNode[]
}

function buildTree(folders: FolderNode[]): TreeNode[] {
  const byId = new Map<string, TreeNode>()
  folders.forEach((folder) => byId.set(folder.id, { ...folder, children: [] }))
  const roots: TreeNode[] = []
  byId.forEach((node) => {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  })
  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name))
    nodes.forEach((node) => sortNodes(node.children))
  }
  sortNodes(roots)
  return roots
}

function totalDocuments(nodes: TreeNode[]): number {
  return nodes.reduce((sum, node) => sum + node.documentCount + totalDocuments(node.children), 0)
}

export function FolderTree({
  folders,
  activeFolderId,
  onSelect,
  onNewFolder,
  onDeleteFolder,
  disabled,
  className,
}: {
  folders: FolderNode[]
  activeFolderId: string | null
  onSelect: (folderId: string | null) => void
  onNewFolder: (parentId: string | null) => void
  onDeleteFolder: (folder: FolderNode) => void
  disabled?: boolean
  className?: string
}) {
  const tree = React.useMemo(() => buildTree(folders), [folders])
  const [collapsed, setCollapsed] = React.useState<Set<string>>(new Set())

  function toggle(id: string) {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const renderNodes = (nodes: TreeNode[], depth: number) => (
    <ul className={cn(depth === 0 ? 'space-y-0.5' : 'space-y-0.5')}>
      {nodes.map((node) => {
        const hasChildren = node.children.length > 0
        const isCollapsed = collapsed.has(node.id)
        const isActive = activeFolderId === node.id
        return (
          <li key={node.id}>
            <div
              className={cn(
                'group flex items-center gap-1 rounded-lg pr-1.5 kc-transition',
                isActive ? 'bg-gold-tint' : 'hover:bg-surface',
                depth > 0 && 'ml-4'
              )}
            >
              <button
                type="button"
                onClick={() => hasChildren && toggle(node.id)}
                aria-label={hasChildren ? (isCollapsed ? `Expand ${node.name}` : `Collapse ${node.name}`) : undefined}
                aria-expanded={hasChildren ? !isCollapsed : undefined}
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded',
                  hasChildren ? 'text-ink-tertiary hover:text-ink' : 'invisible'
                )}
              >
                <ChevronRight
                  className={cn('h-3.5 w-3.5 kc-transition', !isCollapsed && 'rotate-90')}
                />
              </button>
              <button
                type="button"
                onClick={() => onSelect(node.id)}
                className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left"
                aria-current={isActive ? 'true' : undefined}
              >
                {isActive ? (
                  <FolderOpen className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                ) : (
                  <Folder className="h-4 w-4 shrink-0 text-ink-tertiary" aria-hidden="true" />
                )}
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate text-[13px]',
                    isActive ? 'font-medium text-ink' : 'text-ink-secondary'
                  )}
                >
                  {node.name}
                </span>
                <span className="tnum text-[11px] text-ink-tertiary">{node.documentCount}</span>
              </button>
              <span
                className={cn(
                  'flex shrink-0 items-center gap-0.5 opacity-0 kc-transition group-hover:opacity-100 focus-within:opacity-100',
                  disabled && 'hidden'
                )}
              >
                <button
                  type="button"
                  onClick={() => onNewFolder(node.id)}
                  aria-label={`New folder inside ${node.name}`}
                  className="flex h-6 w-6 items-center justify-center rounded text-ink-tertiary hover:text-gold"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteFolder(node)}
                  aria-label={`Delete folder ${node.name}`}
                  className="flex h-6 w-6 items-center justify-center rounded text-ink-tertiary hover:text-crimson"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
            {!isCollapsed && node.children.length > 0 ? renderNodes(node.children, depth + 1) : null}
          </li>
        )
      })}
    </ul>
  )

  return (
    <div className={cn('kc-card flex flex-col p-4', className)}>
      <div className="flex items-center justify-between">
        <h2 className="eyebrow">Folders</h2>
        <button
          type="button"
          onClick={() => onNewFolder(null)}
          disabled={disabled}
          className="inline-flex items-center gap-1 rounded-full border border-hairline bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink-secondary kc-transition hover:border-hairline-strong hover:text-ink disabled:opacity-50"
        >
          <FolderPlus className="h-3 w-3" aria-hidden="true" />
          New folder
        </button>
      </div>

      <div className="mt-3">
        <button
          type="button"
          onClick={() => onSelect(null)}
          className={cn(
            'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] kc-transition',
            activeFolderId === null ? 'bg-gold-tint font-medium text-ink' : 'text-ink-secondary hover:bg-surface'
          )}
          aria-current={activeFolderId === null ? 'true' : undefined}
        >
          <FolderOpen className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate">All documents</span>
          <span className="tnum text-[11px] text-ink-tertiary">{totalDocuments(tree)}</span>
        </button>
      </div>

      <div className="scroll-slim mt-1 max-h-[380px] overflow-y-auto pr-0.5">
        {folders.length === 0 ? (
          <p className="px-2 py-4 text-xs leading-relaxed text-ink-tertiary">
            No folders yet. Create one to group documents by matter, client or year.
          </p>
        ) : (
          renderNodes(tree, 0)
        )}
      </div>
    </div>
  )
}
