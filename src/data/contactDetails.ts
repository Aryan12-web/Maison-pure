type ContactDetails = {
  email: string | null
  socials: readonly {
    name: string
    href: string | null
  }[]
}

const contactDetails: ContactDetails = {
  email: 'redcorn864@gmail.com',
  socials: [
    { name: 'Instagram', href: 'https://www.instagram.com/artbystudio.co/' },
    { name: 'Pinterest', href: null },
  ],
}

export default contactDetails
