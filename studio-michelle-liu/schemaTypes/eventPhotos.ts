import {defineType, defineField, defineArrayMember} from 'sanity'
import {CalendarIcon} from '@sanity/icons'

/**
 * Photos from an event, shown in its post on the Events page.
 * Titles, dates and covers come from Luma; the link matches the two up.
 */
export const eventPhotos = defineType({
  name: 'eventPhotos',
  title: 'Event Photos',
  type: 'document',
  icon: CalendarIcon,
  fields: [
    defineField({
      name: 'title',
      title: 'Event Name',
      type: 'string',
      description: 'Only for finding it here. The site uses the name from Luma.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'lumaUrl',
      title: 'Luma Link',
      type: 'url',
      description: 'The public event link, e.g. https://luma.com/jqwzas3v',
      validation: (rule) => [
        rule.required(),
        rule.custom(
          (url) =>
            !url ||
            /^https:\/\/(www\.)?(luma\.com|lu\.ma)\/[\w.-]+\/?([?#].*)?$/.test(url) ||
            'Use the public event link, like https://luma.com/jqwzas3v',
        ),
      ],
    }),
    defineField({
      name: 'photos',
      title: 'Photos',
      type: 'array',
      description: 'Drop in as many as you like. Drag to reorder; they show right after the cover.',
      of: [defineArrayMember({type: 'image'})],
      options: {layout: 'grid'},
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'lumaUrl', media: 'photos.0'},
  },
})
